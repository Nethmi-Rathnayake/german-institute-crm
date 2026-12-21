"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Reveal } from "@/components/ui/reveal";

const schema = z.object({ email: z.string().trim().pipe(z.email()) });

/** Validates the address but sends and stores nothing: there is no backend yet. */
export function NewsletterForm() {
  const t = useTranslations("Newsletter");
  const id = useId();
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: "" } });
  const messageId = `${id}-message`;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(
        () => setSubmitted(true),
        () => setSubmitted(false),
      )}
    >
      <label htmlFor={id} className="sr-only">
        {t("emailLabel")}
      </label>
      <div className="flex flex-col gap-3">
        <Input
          id={id}
          type="email"
          autoComplete="email"
          icon={Mail}
          placeholder={t("emailPlaceholder")}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={messageId}
          className="min-w-0 focus-visible:outline-white"
          {...register("email")}
        />
        <Reveal className="grid">
          <Button type="submit" variant="accent">
            {t("submit")}
          </Button>
        </Reveal>
      </div>
      <p id={messageId} aria-live="polite" className="mt-3 text-sm empty:mt-0">
        {errors.email ? t("invalidEmail") : submitted && t("unavailable")}
      </p>
    </form>
  );
}
