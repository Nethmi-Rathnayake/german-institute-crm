import { SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function PaymentNotFound() {
  const t = useTranslations("Payments.notFound");

  return (
    <Card>
      <EmptyState
        icon={SearchX}
        title={t("title")}
        description={t("description")}
        action={<ButtonLink href="/admin/payments">{t("action")}</ButtonLink>}
      />
    </Card>
  );
}
