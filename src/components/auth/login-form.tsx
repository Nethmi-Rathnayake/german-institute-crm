"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect } from "react";
import { useForm } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { login } from "@/lib/auth/actions";
import { loginSchema } from "@/lib/validation/auth";
import { FormSubmit } from "./form-submit";
import { ResendVerification } from "./resend-verification";
import { TextLink } from "./text-link";
import { useAuthAction } from "./use-auth-action";
import { useFieldError } from "./use-field-error";

type LoginFormProps = {
  /** Server Action that signs in and decides who may enter. */
  action?: typeof login;
  submitLabel?: string;
};

export function LoginForm({ action = login, submitLabel }: LoginFormProps) {
  const t = useTranslations("Auth");
  const fieldError = useFieldError();
  const { run, reset, result, isLeaving } = useAuthAction();
  const {
    register,
    getValues,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: false },
  });

  // Next.js keeps visited pages alive, so clear the password when leaving.
  useLayoutEffect(
    () => () => {
      resetField("password");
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
        // Set by the proxy when it redirects from a protected page.
        const next = new URLSearchParams(window.location.search).get("next");
        await run(() => action(values, next));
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
      <FormField label={t("password")} error={fieldError(errors.password)} required>
        {(control) => (
          <PasswordInput
            autoComplete="current-password"
            {...control}
            {...register("password")}
          />
        )}
      </FormField>
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
        <Checkbox label={t("login.remember")} {...register("remember")} />
        <TextLink href="/forgot-password">{t("login.forgot")}</TextLink>
      </div>
      <FormSubmit
        label={submitLabel ?? t("login.submit")}
        loading={isSubmitting || isLeaving}
        result={result}
      />
      {result?.message === "emailNotVerified" && (
        <ResendVerification email={getValues("email")} />
      )}
    </form>
  );
}
