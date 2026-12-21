import { useTranslations } from "next-intl";
import type { AuthErrorKey } from "@/lib/validation/auth";

/** Translates the message key that the auth schemas report. */
export function useFieldError() {
  const t = useTranslations("Auth.errors");
  return (error?: { message?: string }) =>
    error?.message ? t(error.message as AuthErrorKey) : undefined;
}
