import "server-only";
import { createClient } from "@/lib/supabase/server";
import { DOCUMENT_TYPES } from "@/lib/validation/document";
import type { SlipType } from "@/lib/validation/payment";

/** Private bucket, created by the migration. Its rules decide who may read a file. */
export const DOCUMENT_BUCKET = "student-documents";

/** Long enough to open a file, short enough that a copied link soon stops working. */
const LINK_SECONDS = 120;

/**
 * "<student id>/<kind>-<random>.<ext>": the storage rules require the student's own
 * folder, and the functions the prefix ("photo" or "doc").
 */
export const newObjectPath = (studentId: string, kind: "photo" | "doc", type: SlipType) =>
  `${studentId}/${kind}-${crypto.randomUUID()}.${DOCUMENT_TYPES[type]}`;

/**
 * A short-lived link to a file, as the signed-in user. Storage refuses it unless its
 * rules allow this user to read the file. With `download`, the browser saves it under
 * that name. Null if signing failed.
 */
export async function getFileLink(path: string, download?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .createSignedUrl(path, LINK_SECONDS, download ? { download } : undefined);
  if (error) {
    console.error("Signing a file link failed:", error.name);
    return null;
  }
  return data.signedUrl;
}
