import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { PaymentStatus } from "@/lib/domain";

const tones = { pending: "warning", confirmed: "success", rejected: "danger" } as const;

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const t = useTranslations("Payments.status");
  return <Badge tone={tones[status]}>{t(status)}</Badge>;
}
