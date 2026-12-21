import "server-only";
import { createClient } from "@/lib/supabase/server";
import { SLIP_TYPES, type SlipType } from "@/lib/validation/payment";

/** Private bucket, created by the migration. Its rules decide who may read a slip. */
export const SLIP_BUCKET = "payment-slips";

/** Long enough to open a slip, short enough that a copied link soon stops working. */
const LINK_SECONDS = 120;

const signatures: Record<SlipType, (bytes: Uint8Array) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v),
  "image/webp": (b) =>
    String.fromCharCode(...b.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  "application/pdf": (b) => String.fromCharCode(...b.slice(0, 5)) === "%PDF-",
};

/** Whether the file really is what its type claims, which the browser only guesses. */
export async function hasMatchingContent(file: File, type: SlipType) {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  return signatures[type](head);
}

/** "<student id>/<random>.<ext>": the storage rules require the student's own folder. */
export const newSlipPath = (studentId: string, type: SlipType) =>
  `${studentId}/${crypto.randomUUID()}.${SLIP_TYPES[type]}`;

/**
 * A short-lived link to a slip, as the signed-in user. Storage refuses it unless
 * its rules allow this user to read the slip. Null if that failed.
 */
export async function getSlipLink(path: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(SLIP_BUCKET)
    .createSignedUrl(path, LINK_SECONDS);
  if (error) {
    console.error("Signing a slip link failed:", error.name);
    return null;
  }
  return data.signedUrl;
}
