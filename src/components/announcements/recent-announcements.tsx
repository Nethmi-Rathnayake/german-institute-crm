import { ArrowRight, Megaphone } from "lucide-react";
import { useTranslations } from "next-intl";
import { ChartCard } from "@/components/dashboard/chart-card";
import { Notice } from "@/components/ui/notice";
import { Link } from "@/i18n/navigation";
import type { MyAnnouncement } from "@/lib/announcements/types";
import { AnnouncementCard } from "./announcement-card";

/** How many announcements the student dashboard shows. */
export const RECENT_ANNOUNCEMENTS = 3;

/** The newest published announcements on the student dashboard. */
export function RecentAnnouncements({
  announcements,
}: {
  /** Null if they could not be loaded. */
  announcements: MyAnnouncement[] | null;
}) {
  const t = useTranslations("Announcements.recent");

  return (
    <ChartCard
      title={t("title")}
      description={t("description")}
      action={
        <Link
          href="/student/announcements"
          className="group inline-flex shrink-0 items-center gap-1 py-1 text-sm font-semibold text-primary hover:underline"
        >
          {t("viewAll")}
          <ArrowRight
            aria-hidden
            className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
          />
        </Link>
      }
    >
      {announcements === null ? (
        <Notice tone="error">{t("error")}</Notice>
      ) : announcements.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <span className="grid size-12 place-items-center bg-primary-soft text-primary [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]">
            <Megaphone aria-hidden className="size-6" />
          </span>
          <p className="text-sm text-muted">{t("empty")}</p>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-3">
          {announcements.map((announcement) => (
            <li key={announcement.id}>
              <AnnouncementCard announcement={announcement} />
            </li>
          ))}
        </ul>
      )}
    </ChartCard>
  );
}
