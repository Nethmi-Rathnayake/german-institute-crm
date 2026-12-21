import { UserX } from "lucide-react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { LogoutButton } from "@/components/auth/logout-button";
import { EmptyState } from "@/components/ui/empty-state";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AccountInactive");
  return { title: t("title"), robots: { index: false } };
}

/** Where deactivated students land. Their login works, the student area does not. */
export default function AccountInactivePage() {
  const t = useTranslations("AccountInactive");

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <EmptyState
        icon={UserX}
        title={t("title")}
        description={t("description")}
        action={<LogoutButton tone="light" />}
      />
    </main>
  );
}
