import { z } from "zod";
import type messages from "../../../messages/en.json";

export type PaymentErrorKey = keyof (typeof messages)["Payments"]["errors"];
const key = (name: PaymentErrorKey) => name;

/** Also set on the storage bucket in the migration. Keep both the same. */
export const SLIP_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
} as const;
export type SlipType = keyof typeof SLIP_TYPES;
export const MAX_SLIP_BYTES = 5 * 1024 * 1024;

export const isSlipType = (type: string): type is SlipType => type in SLIP_TYPES;

/** Checks the file before it is sent, and again on the server. */
export const slipFile = z
  .instanceof(File, { error: key("slipRequired") })
  .refine((file) => file.size > 0, key("slipRequired"))
  .refine((file) => isSlipType(file.type), key("slipType"))
  .refine((file) => file.size <= MAX_SLIP_BYTES, key("slipTooLarge"));

/** The fields besides the file. Amounts have at most two decimals. */
export const paymentSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, key("amountRequired"))
    .transform((value) => value.replace(/[,\s]/g, ""))
    .pipe(
      z
        .string()
        .regex(/^\d{1,9}(\.\d{1,2})?$/, key("amountInvalid"))
        .transform(Number)
        .refine((value) => value > 0, key("amountInvalid")),
    ),
  reference: z
    .string()
    .trim()
    .min(1, key("referenceRequired"))
    .min(3, key("referenceInvalid"))
    .max(50, key("referenceInvalid")),
  note: z.string().trim().max(500, key("noteTooLong")),
  /** The rejected payment that this slip corrects. */
  replaces: z.union([z.literal(""), z.uuid()]),
});

export const rejectionSchema = z
  .string()
  .trim()
  .min(1, key("reasonRequired"))
  .max(500, key("reasonTooLong"));
