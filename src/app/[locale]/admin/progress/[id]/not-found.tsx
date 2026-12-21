import { UserX } from "lucide-react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function StudentNotFound() {
  const t = useTranslations("Students.notFound");

  return (
    <Card>
      <EmptyState
        icon={UserX}
        title={t("title")}
        description={t("description")}
        action={<ButtonLink href="/admin/students">{t("action")}</ButtonLink>}
      />
    </Card>
  );
}
