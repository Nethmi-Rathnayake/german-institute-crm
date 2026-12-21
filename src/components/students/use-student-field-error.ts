import { useTranslations } from "next-intl";
import { useFieldError } from "@/components/auth/use-field-error";
import type { StudentErrorKey } from "@/lib/validation/student";

/** Translates the keys of the student schema, some of which belong to Auth. */
export function useStudentFieldError() {
  const t = useTranslations("Students.errors");
  const authError = useFieldError();
  return (error?: { message?: string }) => {
    const key = error?.message as StudentErrorKey | undefined;
    return key && t.has(key) ? t(key) : authError(error);
  };
}
