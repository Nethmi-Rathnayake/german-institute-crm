"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useLayoutEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";
import { updatePassword } from "@/lib/auth/actions";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { FormSubmit } from "./form-submit";
import { PasswordChecklist } from "./password-checklist";
import { useAuthAction } from "./use-auth-action";
import { useFieldError } from "./use-field-error";

export function ResetPasswordForm() {
  const t = useTranslations("Auth");
  const fieldError = useFieldError();
  const { run, reset, result, isLeaving } = useAuthAction();
  const {
    register,
    control,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const password = useWatch({ control, name: "password" });

  // Next.js keeps visited pages alive, so clear the passwords when leaving.
  useLayoutEffect(
    () => () => {
      resetField("password");
      resetField("confirmPassword");
      reset();
    },
    [resetField, reset],
  );

  return (
    <form
      noValidate
      // Keeps the password out of the URL if sent before JavaScript has loaded.
      method="post"
      onSubmit={handleSubmit(async (values) => {
        await run(() => updatePassword(values));
      }, reset)}
      className="flex flex-col gap-5"
    >
      <FormField
        label={t("resetPassword.password")}
        hint={<PasswordChecklist password={password} />}
        error={fieldError(errors.password)}
        required
      >
        {(control) => (
          <PasswordInput
            autoComplete="new-password"
            {...control}
            {...register("password", { deps: ["confirmPassword"] })}
          />
        )}
      </FormField>
      <FormField
        label={t("register.confirmPassword")}
        error={fieldError(errors.confirmPassword)}
        required
      >
        {(control) => (
          <PasswordInput
            autoComplete="new-password"
            {...control}
            {...register("confirmPassword")}
          />
        )}
      </FormField>
      <FormSubmit
        label={t("resetPassword.submit")}
        loading={isSubmitting || isLeaving}
        result={result}
      />
    </form>
  );
}
