"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useLayoutEffect } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { requestPasswordReset } from "@/lib/auth/actions";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { FormSubmit } from "./form-submit";
import { useAuthAction } from "./use-auth-action";
import { useFieldError } from "./use-field-error";

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  const fieldError = useFieldError();
  const locale = useLocale();
  const { run, reset, result } = useAuthAction();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  // Next.js keeps visited pages alive, so drop the message when leaving.
  useLayoutEffect(() => reset, [reset]);

  return (
    <form
      noValidate
      method="post"
      onSubmit={handleSubmit(async (values) => {
        await run(() => requestPasswordReset(values, locale));
      }, reset)}
      className="flex flex-col gap-5"
    >
      <FormField label={t("email")} error={fieldError(errors.email)} required>
        {(control) => (
          <Input
            type="email"
            autoComplete="username"
            icon={Mail}
            {...control}
            {...register("email")}
          />
        )}
      </FormField>
      <FormSubmit
        label={t("forgotPassword.submit")}
        loading={isSubmitting}
        result={result}
      />
    </form>
  );
}
