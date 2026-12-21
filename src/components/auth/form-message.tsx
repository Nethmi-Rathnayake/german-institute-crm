import { useTranslations } from "next-intl";
import { Notice } from "@/components/ui/notice";
import type { AuthMessageKey } from "@/lib/auth/messages";

export function FormMessage({
  tone,
  message,
}: {
  tone: "success" | "error";
  message: AuthMessageKey;
}) {
  const t = useTranslations("Auth.messages");

  return (
    <Notice tone={tone}>
      <p>{t(message)}</p>
    </Notice>
  );
}
