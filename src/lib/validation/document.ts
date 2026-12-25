import { z } from "zod";
import type messages from "../../../messages/en.json";
import { MAX_SLIP_BYTES, SLIP_TYPES, isSlipType } from "./payment";

export type DocumentErrorKey = keyof (typeof messages)["Documents"]["errors"];
const key = (name: DocumentErrorKey) => name;

/** Also the enum `document_category` in the migration. Keep both the same. */
export const DOCUMENT_CATEGORIES = [
  "cv",
  "passport",
  "nic",
  "ol_certificate",
  "al_certificate",
  "degree_certificate",
  "german_certificate",
  "work_certificate",
  "other",
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

/** Categories that hold one document, which the student replaces instead of adding. */
export const SINGLE_CATEGORIES = [
  "cv",
  "passport",
  "nic",
  "ol_certificate",
  "al_certificate",
] as const satisfies readonly DocumentCategory[];

export const isSingleCategory = (category: DocumentCategory) =>
  (SINGLE_CATEGORIES as readonly string[]).includes(category);

/** Same types and size as the bucket "student-documents" in the migration. */
export const DOCUMENT_TYPES = SLIP_TYPES;
export const MAX_DOCUMENT_BYTES = MAX_SLIP_BYTES;

/** Photos: the image types only. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const isPhotoType = (type: string) => (PHOTO_TYPES as readonly string[]).includes(type);

export const documentFile = z
  .instanceof(File, { error: key("fileRequired") })
  .refine((file) => file.size > 0, key("fileRequired"))
  .refine((file) => isSlipType(file.type), key("fileType"))
  .refine((file) => file.size <= MAX_DOCUMENT_BYTES, key("fileTooLarge"));

export const photoFile = z
  .instanceof(File, { error: key("photoRequired") })
  .refine((file) => file.size > 0, key("photoRequired"))
  .refine((file) => isPhotoType(file.type), key("photoType"))
  .refine((file) => file.size <= MAX_DOCUMENT_BYTES, key("fileTooLarge"));

export const documentSchema = z.object({
  category: z.enum(DOCUMENT_CATEGORIES, key("categoryRequired")),
  title: z.string().trim().max(100, key("titleTooLong")),
});
