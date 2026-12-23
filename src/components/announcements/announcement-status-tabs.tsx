import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  ANNOUNCEMENTS_PATH,
  toAnnouncementQuery,
  type AnnouncementFilters,
} from "@/lib/announcements/filters";
import { cn } from "@/lib/cn";
import { ANNOUNCEMENT_STATUSES, type AnnouncementStatus } from "@/lib/domain";

type AnnouncementStatusTabsProps = {
  filters: AnnouncementFilters;
  /** All announcements of each status, whatever the filters. */
  counts: Record<AnnouncementStatus, number>;
};

/** One tap to the announcements of one status. Keeps the search, starts at page 1. */
export function AnnouncementStatusTabs({ filters, counts }: AnnouncementStatusTabsProps) {
  const t = useTranslations("Announcements");
  const format = useFormatter();
  const tabs: { status: AnnouncementStatus | ""; label: string }[] = [
    { status: "", label: t("filters.allStatuses") },
    ...ANNOUNCEMENT_STATUSES.map((status) => ({ status, label: t(`status.${status}`) })),
  ];

  return (
    <nav aria-label={t("filters.status")}>
      <ul className="grid grid-cols-3 border-b border-border sm:flex sm:gap-1">
        {tabs.map(({ status, label }) => {
          const isCurrent = filters.status === status;
          return (
            <li key={status || "all"}>
              <Link
                href={`${ANNOUNCEMENTS_PATH}${toAnnouncementQuery({ ...filters, status, page: 1 })}`}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 border-b-2 px-1 py-2.5 text-center text-xs font-semibold transition-colors sm:px-3 sm:text-sm",
                  isCurrent
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:border-border hover:text-foreground",
                )}
              >
                {label}
                {status && (
                  <span className="rounded-sm bg-background px-1.5 py-0.5 text-xs text-muted tabular-nums">
                    {format.number(counts[status])}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
