"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, type FieldError } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { useVisit } from "@/components/ui/use-visit";
import { contactSchema, type ContactErrorKey } from "@/lib/validation/contact";

export function ContactForm() {
  return <Fields key={useVisit()} />;
}

/**
 * Checks the message but sends and stores nothing: there is no backend for it
 * yet, and the form says so before and after submitting.
 */
function Fields() {
  const t = useTranslations("Pages.contact.form");
  const [result, setResult] = useState<"notSent" | "invalid" | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", phone: "", subject: "", message: "" },
  });
  const fieldError = (error: FieldError | undefined) =>
    error?.message && t(`errors.${error.message as ContactErrorKey}`);

  return (
    <form
      noValidate
      onSubmit={handleSubmit(
        () => setResult("notSent"),
        () => setResult("invalid"),
      )}
      className="flex flex-col gap-5"
    >
      <Notice tone="info">{t("unavailable")}</Notice>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={t("name")} error={fieldError(errors.name)} required>
          {(control) => <Input autoComplete="name" {...control} {...register("name")} />}
        </FormField>
        <FormField label={t("email")} error={fieldError(errors.email)} required>
          {(control) => (
            <Input type="email" autoComplete="email" {...control} {...register("email")} />
          )}
        </FormField>
        <FormField label={t("phone")} hint={t("phoneHint")} error={fieldError(errors.phone)}>
          {(control) => (
            <Input type="tel" autoComplete="tel" {...control} {...register("phone")} />
          )}
        </FormField>
        <FormField label={t("subject")} error={fieldError(errors.subject)} required>
          {(control) => <Input {...control} {...register("subject")} />}
        </FormField>
      </div>
      <FormField label={t("message")} error={fieldError(errors.message)} required>
        {(control) => <Textarea rows={6} {...control} {...register("message")} />}
      </FormField>
      <div aria-live="polite">
        {result && (
          <Notice tone={result === "invalid" ? "error" : "info"}>{t(result)}</Notice>
        )}
      </div>
      <Button type="submit" variant="accent" size="lg" className="group self-start max-sm:w-full">
        {t("submit")}
        <Send
          aria-hidden
          className="size-4 transition-transform motion-safe:group-hover:translate-x-1"
        />
      </Button>
    </form>
  );
}
