import { ShieldX } from "lucide-react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AccessDenied");
  return { title: t("title"), robots: { index: false } };
}

export default function AccessDeniedPage() {
  const t = useTranslations("AccessDenied");

  return (
    <main className="flex min-h-dvh items-center justify-center">
      <EmptyState
        icon={ShieldX}
        title={t("title")}
        description={t("description")}
        action={<ButtonLink href="/">{t("action")}</ButtonLink>}
      />
    </main>
  );
}
