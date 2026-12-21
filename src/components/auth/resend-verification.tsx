"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { resendVerification } from "@/lib/auth/actions";
import { FormMessage } from "./form-message";
import { useAuthAction } from "./use-auth-action";

export function ResendVerification({ email }: { email: string }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const { run, result } = useAuthAction();
  const [isSending, setIsSending] = useState(false);

  async function handleClick() {
    setIsSending(true);
    await run(() => resendVerification(email, locale));
    setIsSending(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <Button variant="secondary" loading={isSending} onClick={handleClick}>
        {t("resendVerification")}
      </Button>
      <div role="status" className="empty:hidden">
        {result && (
          <FormMessage tone={result.ok ? "success" : "error"} message={result.message} />
        )}
      </div>
    </div>
  );
}
