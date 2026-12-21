"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Phone, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useLayoutEffect, useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input, Select } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { PasswordInput } from "@/components/ui/password-input";
import { register as createAccount } from "@/lib/auth/actions";
import type { Level } from "@/lib/students/types";
import { registerSchema } from "@/lib/validation/auth";
import { FormSubmit } from "./form-submit";
import { PasswordChecklist } from "./password-checklist";
import { TextLink } from "./text-link";
import { useAuthAction } from "./use-auth-action";
import { useFieldError } from "./use-field-error";
import { VerificationSent } from "./verification-sent";
import { useLevelName } from "@/components/progress/use-level-name";

/** `levels` is null if they could not be loaded; then nobody can register. */
export function RegisterForm({ levels }: { levels: Level[] | null }) {
  const t = useTranslations("Auth");
  const levelName = useLevelName();
  const fieldError = useFieldError();
  const locale = useLocale();
  const { run, reset, result, isLeaving } = useAuthAction();
  const [sentTo, setSentTo] = useState("");
  const {
    register,
    control,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      level: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
  });

  const password = useWatch({ control, name: "password" });

  // Next.js keeps visited pages alive, so clear the passwords when leaving.
  useLayoutEffect(
    () => () => {
      resetField("password");
      resetField("confirmPassword");
      setSentTo("");
      reset();
    },
    [resetField, reset],
  );

  if (sentTo) return <VerificationSent email={sentTo} />;

  // A new tab, so that reading the terms does not interrupt the form.
  const legalLink = (href: string) =>
    function LegalLink(chunks: ReactNode) {
      return (
        <TextLink href={href} target="_blank">
          {chunks}
          <span className="sr-only"> {t("newTab")}</span>
        </TextLink>
      );
    };

  return (
    <form
      noValidate
      // Keeps the password out of the URL if sent before JavaScript has loaded.
      method="post"
      onSubmit={handleSubmit(async (values) => {
        const outcome = await run(() => createAccount(values, locale));
        if (outcome.ok && "message" in outcome) setSentTo(values.email);
      }, reset)}
      className="@container flex flex-col gap-5"
    >
      {/* Two columns where the card, not just the screen, is wide enough. */}
      <div className="grid gap-5 @md:grid-cols-2">
        <div className="@md:col-span-2">
          <FormField
            label={t("register.fullName")}
            error={fieldError(errors.fullName)}
            required
          >
            {(control) => (
              <Input
                autoComplete="name"
                icon={User}
                {...control}
                {...register("fullName")}
              />
            )}
          </FormField>
        </div>
        <FormField label={t("email")} error={fieldError(errors.email)} required>
          {(control) => (
            <Input
              type="email"
              autoComplete="email"
              icon={Mail}
              {...control}
              {...register("email")}
            />
          )}
        </FormField>
        <FormField
          label={t("register.phone")}
          hint={t("register.phoneHint")}
          error={fieldError(errors.phone)}
          required
        >
          {(control) => (
            <Input
              type="tel"
              autoComplete="tel"
              icon={Phone}
              {...control}
              {...register("phone")}
            />
          )}
        </FormField>
        <div className="@md:col-span-2">
          <FormField
            label={t("register.level")}
            hint={t("register.levelHint")}
            error={fieldError(errors.level)}
            required
          >
            {(control) => (
              <Select disabled={!levels} {...control} {...register("level")}>
                <option value="">{t("register.levelPlaceholder")}</option>
                {levels?.map((level) => (
                  <option key={level.id} value={level.code}>
                    {level.code} – {levelName(level)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          {!levels && (
            <div className="mt-2">
              <Notice tone="error">{t("register.levelsUnavailable")}</Notice>
            </div>
          )}
        </div>
        <FormField
          label={t("password")}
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
      </div>
      <Checkbox
        label={t.rich("register.terms", {
          terms: legalLink("/terms"),
          privacy: legalLink("/privacy"),
        })}
        error={fieldError(errors.terms)}
        required
        {...register("terms")}
      />
      <FormSubmit
        label={t("register.submit")}
        loading={isSubmitting || isLeaving}
        result={result}
      />
    </form>
  );
}
