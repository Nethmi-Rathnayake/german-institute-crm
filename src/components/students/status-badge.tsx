import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { StudentStatus } from "@/lib/domain";

const tones = { active: "success", inactive: "danger" } as const;

export function StatusBadge({ status }: { status: StudentStatus }) {
  const t = useTranslations("Students.status");
  return <Badge tone={tones[status]}>{t(status)}</Badge>;
}
