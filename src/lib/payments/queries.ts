import "server-only";
import { cache } from "react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE, type PaymentFilters } from "./filters";

// The database decides who may see what: admins all payments, students their own.
// Pages must still call requireArea first.

const report = (what: string, code: string | undefined) => {
  console.error(`Loading ${what} failed:`, code);
  return null;
};

/** One page of payments for admins, or null if it could not be loaded. */
export async function getPayments(filters: PaymentFilters, studentId?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_payments", {
    search: filters.search,
    with_status: filters.status || null,
    of_student: studentId ?? null,
    page_number: filters.page,
    page_size: studentId ? 100 : PAGE_SIZE,
  });
  return error ? report("the payments", error.code) : data;
}

/** For admins. Null if there is no such payment, undefined if loading failed. */
export const getPayment = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_payment", { payment_id: id });
  if (error) {
    report("a payment", error.code);
    return undefined;
  }
  return data;
});

/** The signed-in student's own payments, newest first, or null on failure. */
export const getMyPayments = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_payments");
  return error ? report("own payments", error.code) : data;
});
