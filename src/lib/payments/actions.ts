"use server";

import { z } from "zod";
import type messages from "../../../messages/en.json";
import { getUserForArea } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { paymentSchema, rejectionSchema, slipFile } from "@/lib/validation/payment";
import { hasMatchingContent, newSlipPath, SLIP_BUCKET } from "./slips";

// Anyone can call these functions with any arguments, so each one checks the
// caller first and validates every input again. The database and the storage
// rules check once more.

export type PaymentMessageKey = keyof (typeof messages)["Payments"]["messages"];

export type PaymentResult = { ok: boolean; message: PaymentMessageKey; id?: string };

const fail = (message: PaymentMessageKey): PaymentResult => ({ ok: false, message });

const problems = new Set<PaymentMessageKey>([
  "notFound",
  "notReplaceable",
  "slipMissing",
  "invalidInput",
  "alreadyReviewed",
  "reasonRequired",
]);
const toProblem = (problem: string) =>
  fail(problems.has(problem as PaymentMessageKey) ? (problem as PaymentMessageKey) : "unexpected");

function reportFailure(action: string, code: string | undefined) {
  console.error(`${action} failed:`, code);
  return fail("unexpected");
}

/**
 * A student uploads a bank slip into their own folder of the private bucket, then
 * records it as a pending payment. Only active students get past the first check.
 */
export async function submitPayment(form: FormData): Promise<PaymentResult> {
  const user = await getUserForArea("student");
  if (!user) return fail("notAllowed");

  const file = slipFile.safeParse(form.get("slip"));
  const fields = paymentSchema.safeParse({
    amount: form.get("amount"),
    reference: form.get("reference"),
    note: form.get("note") ?? "",
    replaces: form.get("replaces") ?? "",
  });
  if (!file.success || !fields.success) return fail("invalidInput");
  const slip = file.data;
  const type = slip.type as Parameters<typeof newSlipPath>[1];
  if (!(await hasMatchingContent(slip, type))) return fail("slipType");

  const supabase = await createClient();
  const path = newSlipPath(user.id, type);
  const upload = await supabase.storage
    .from(SLIP_BUCKET)
    .upload(path, slip, { contentType: type, upsert: false });
  if (upload.error) {
    console.error("Uploading a slip failed:", upload.error.name);
    return fail("uploadFailed");
  }

  const { amount, reference, note, replaces } = fields.data;
  const { data, error } = await supabase.rpc("submit_payment", {
    amount,
    slip_path: path,
    slip_name: slip.name.slice(0, 200) || path,
    slip_reference: reference,
    note: note || null,
    replaces: replaces || null,
  });
  // The slip stays in storage without a payment. Nobody can see it there but the
  // student and the admins, and it does no harm.
  if (error) return reportFailure("Recording a payment", error.code);
  if ("problem" in data) return toProblem(data.problem);
  return { ok: true, message: "submitted", id: data.id };
}

/** An admin confirms a payment. Records who did it and when. */
export async function confirmPayment(id: unknown): Promise<PaymentResult> {
  return review(id, "confirmed", null);
}

/** An admin rejects a payment with a reason, which the student sees. */
export async function rejectPayment(id: unknown, reason: unknown): Promise<PaymentResult> {
  const parsed = rejectionSchema.safeParse(reason);
  if (!parsed.success) return fail("reasonRequired");
  return review(id, "rejected", parsed.data);
}

async function review(
  id: unknown,
  status: "confirmed" | "rejected",
  reason: string | null,
): Promise<PaymentResult> {
  if (!(await getUserForArea("admin"))) return fail("notAllowed");
  const paymentId = z.uuid().safeParse(id);
  if (!paymentId.success) return fail("invalidInput");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("review_payment", {
    payment_id: paymentId.data,
    new_status: status,
    reason,
  });
  if (error) return reportFailure("Reviewing a payment", error.code);
  if ("problem" in data) return toProblem(data.problem);
  return { ok: true, message: status, id: paymentId.data };
}
