"use server";

import { z } from "zod";
import type messages from "../../../messages/en.json";
import { getUserForArea } from "@/lib/auth/session";
import { hasMatchingContent } from "@/lib/payments/slips";
import { createClient } from "@/lib/supabase/server";
import { documentFile, documentSchema, photoFile } from "@/lib/validation/document";
import type { SlipType } from "@/lib/validation/payment";
import { DOCUMENT_BUCKET, newObjectPath } from "./storage";

// Anyone can call these functions with any arguments, so each one checks the caller
// first and validates every input again. The database and the storage rules check
// once more.

export type DocumentMessageKey = keyof (typeof messages)["Documents"]["messages"];

export type DocumentResult = { ok: boolean; message: DocumentMessageKey; id?: string };

const fail = (message: DocumentMessageKey): DocumentResult => ({ ok: false, message });

const problems = new Set<DocumentMessageKey>([
  "notFound",
  "fileMissing",
  "alreadyAdded",
  "tooMany",
  "invalidInput",
]);
const toProblem = (problem: string) =>
  fail(problems.has(problem as DocumentMessageKey) ? (problem as DocumentMessageKey) : "unexpected");

function reportFailure(action: string, code: string | undefined) {
  console.error(`${action} failed:`, code);
  return fail("unexpected");
}

/**
 * Checks the file's first bytes against its type, then uploads it into the student's
 * own folder. If recording it fails afterwards, the file stays behind unused.
 */
async function upload(userId: string, file: File, kind: "photo" | "doc") {
  const type = file.type as SlipType;
  if (!(await hasMatchingContent(file, type))) return { error: fail("fileType") };
  const supabase = await createClient();
  const path = newObjectPath(userId, kind, type);
  const { error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(path, file, { contentType: type, upsert: false });
  if (error) {
    console.error("Uploading a file failed:", error.name);
    return { error: fail("uploadFailed") };
  }
  return { path };
}

const nameOf = (file: File, path: string) => file.name.slice(0, 200) || path;

/** The student's profile photo. A new one replaces the old, which stays in storage. */
export async function uploadMyPhoto(form: FormData): Promise<DocumentResult> {
  const user = await getUserForArea("student");
  if (!user) return fail("notAllowed");
  const file = photoFile.safeParse(form.get("photo"));
  if (!file.success) return fail("invalidInput");

  const uploaded = await upload(user.id, file.data, "photo");
  if (uploaded.error) return uploaded.error;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_my_photo", { photo_path: uploaded.path });
  if (error) return reportFailure("Saving a photo", error.code);
  if ("problem" in data) return toProblem(data.problem);
  return { ok: true, message: "photoSaved" };
}

/** A new document of a category. */
export async function addDocument(form: FormData): Promise<DocumentResult> {
  const user = await getUserForArea("student");
  if (!user) return fail("notAllowed");
  const file = documentFile.safeParse(form.get("file"));
  const fields = documentSchema.safeParse({
    category: form.get("category"),
    title: form.get("title") ?? "",
  });
  if (!file.success || !fields.success) return fail("invalidInput");

  const uploaded = await upload(user.id, file.data, "doc");
  if (uploaded.error) return uploaded.error;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_my_document", {
    category: fields.data.category,
    file_path: uploaded.path,
    file_name: nameOf(file.data, uploaded.path),
    title: fields.data.title || null,
  });
  if (error) return reportFailure("Recording a document", error.code);
  if ("problem" in data) return toProblem(data.problem);
  return { ok: true, message: "added", id: data.id };
}

/** A new file in place of the one of a document of the student's own. */
export async function replaceDocument(form: FormData): Promise<DocumentResult> {
  const user = await getUserForArea("student");
  if (!user) return fail("notAllowed");
  const id = z.uuid().safeParse(form.get("id"));
  const file = documentFile.safeParse(form.get("file"));
  if (!id.success || !file.success) return fail("invalidInput");

  const uploaded = await upload(user.id, file.data, "doc");
  if (uploaded.error) return uploaded.error;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("replace_my_document", {
    document_id: id.data,
    file_path: uploaded.path,
    file_name: nameOf(file.data, uploaded.path),
  });
  if (error) return reportFailure("Replacing a document", error.code);
  if ("problem" in data) return toProblem(data.problem);
  return { ok: true, message: "replaced", id: id.data };
}
