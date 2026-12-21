"use client";

import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function ErrorPage() {
  const t = useTranslations("ErrorPage");

  return (
    <main className="flex min-h-dvh items-center justify-center">
      <EmptyState
        icon={CircleAlert}
        title={t("title")}
        description={t("description")}
        action={
          <Button onClick={() => window.location.reload()}>{t("action")}</Button>
        }
      />
    </main>
  );
}
