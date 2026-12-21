import { z } from "zod";
import type messages from "../../../messages/en.json";

/** Schemas report message keys, so each form can show them in its language. */
export type AuthErrorKey = keyof (typeof messages)["Auth"]["errors"];
const key = (name: AuthErrorKey) => name;

// Supabase Auth hashes passwords with bcrypt, which accepts at most 72 bytes.
const MAX_PASSWORD_BYTES = 72;

export const email = z
  .string()
  .trim()
  .min(1, key("emailRequired"))
  .pipe(z.email(key("emailInvalid")));

export const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;

/** International number as "+" and digits, e.g. "+493023125000". */
export const normalizePhone = (value: string) =>
  value
    // "+49 (0)30 …": the zero is only dialled within the country.
    .replace("(0)", "")
    .replace(/[\s()./-]/g, "")
    .replace(/^00/, "+")
    // "+94 077 …" and "+49 030 …": the same zero, often left in by mistake.
    .replace(/^\+(94|49)0/, "+$1");

const phone = z
  .string()
  .trim()
  .min(1, key("phoneRequired"))
  .transform(normalizePhone)
  .pipe(z.string().regex(PHONE_PATTERN, key("phoneInvalid")));

/** Requirements for a new password, also shown as a checklist in the form. */
export const passwordRules = {
  length: (value: string) => value.length >= 8,
  letter: (value: string) => /\p{L}/u.test(value),
  number: (value: string) => /\d/.test(value),
};

const newPassword = z
  .string()
  .min(1, key("passwordRequired"))
  .refine(passwordRules.length, key("passwordTooShort"))
  .refine(
    (value) => passwordRules.letter(value) && passwordRules.number(value),
    key("passwordTooSimple"),
  )
  .refine(
    (value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES,
    key("passwordTooLong"),
  );

export const loginSchema = z.object({
  email,
  password: z.string().min(1, key("passwordRequired")),
  remember: z.boolean(),
});

const confirmPassword = z.string().min(1, key("confirmPasswordRequired"));

const passwordsMatch = (data: { password: string; confirmPassword: string }) =>
  data.password === data.confirmPassword;

const passwordPair = z.object({ password: z.string(), confirmPassword });
const passwordMismatch = {
  path: ["confirmPassword"],
  error: key("passwordMismatch"),
  // Compare the passwords even while other fields are still invalid.
  when: ({ value }: { value: unknown }) => passwordPair.safeParse(value).success,
};

export const fullName = z
  .string()
  .trim()
  .min(1, key("fullNameRequired"))
  .max(100, key("fullNameTooLong"));

/**
 * Has no role on purpose, and Zod drops unknown keys, so a submitted role never
 * gets through. The server assigns `PUBLIC_REGISTRATION_ROLE`.
 */
export const registerSchema = z
  .object({
    fullName,
    email,
    phone,
    /** Code of an active level, such as "A1". The server checks it against the database. */
    level: z.string().trim().min(1, key("levelRequired")).max(10, key("levelRequired")),
    password: newPassword,
    confirmPassword,
    terms: z.boolean().refine((accepted) => accepted, key("termsRequired")),
  })
  .refine(passwordsMatch, passwordMismatch);

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword })
  .refine(passwordsMatch, passwordMismatch);
