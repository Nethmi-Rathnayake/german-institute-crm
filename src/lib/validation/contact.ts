import { z } from "zod";
import type messages from "../../../messages/en.json";
import { normalizePhone, PHONE_PATTERN } from "./auth";

export type ContactErrorKey = keyof (typeof messages)["Pages"]["contact"]["form"]["errors"];

const key = (name: ContactErrorKey) => name;

/**
 * The contact form. Also meant for the server action that will send it once a
 * backend exists, so it reports message keys from `Pages.contact.form.errors`.
 */
export const contactSchema = z.object({
  name: z.string().trim().min(1, key("nameRequired")).max(120, key("tooLong")),
  email: z
    .string()
    .trim()
    .min(1, key("emailRequired"))
    .max(254, key("tooLong"))
    .pipe(z.email(key("emailInvalid"))),
  // Optional, but checked like everywhere else when given.
  phone: z
    .string()
    .trim()
    .transform((value) => (value ? normalizePhone(value) : ""))
    .pipe(z.union([z.literal(""), z.string().regex(PHONE_PATTERN, key("phoneInvalid"))])),
  subject: z.string().trim().min(1, key("subjectRequired")).max(150, key("tooLong")),
  message: z
    .string()
    .trim()
    .min(1, key("messageRequired"))
    .min(10, key("messageTooShort"))
    .max(5000, key("tooLong")),
});
