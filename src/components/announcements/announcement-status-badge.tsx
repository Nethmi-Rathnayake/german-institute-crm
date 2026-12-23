import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { AnnouncementStatus } from "@/lib/domain";

const tones = { draft: "neutral", published: "success" } as const;

export function AnnouncementStatusBadge({ status }: { status: AnnouncementStatus }) {
  const t = useTranslations("Announcements.status");
  return <Badge tone={tones[status]}>{t(status)}</Badge>;
}
