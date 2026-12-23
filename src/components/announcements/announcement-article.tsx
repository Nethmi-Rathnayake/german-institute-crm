import { CalendarDays } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { toInstituteDate } from "@/config/institute";
import type { MyAnnouncement } from "@/lib/announcements/types";
import { useAnnouncementFormats } from "./use-announcement-formats";

/** The full text of a published announcement, for students. */
export function AnnouncementArticle({ announcement }: { announcement: MyAnnouncement }) {
  const t = useTranslations("Announcements.mine");
  const formats = useAnnouncementFormats();
  // Mentioned only when it was changed on a later day than it was published.
  const updatedLater =
    toInstituteDate(new Date(announcement.updatedAt)) >
    toInstituteDate(new Date(announcement.publishedAt));

  return (
    <Card>
      <article className="p-5 sm:p-8">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CalendarDays aria-hidden className="size-4" />
            <time dateTime={announcement.announcementDate}>
              {t("postedOn", { date: formats.day(announcement.announcementDate) })}
            </time>
          </span>
          {updatedLater && (
            <time dateTime={announcement.updatedAt}>
              {t("updatedOn", { date: formats.date(announcement.updatedAt) })}
            </time>
          )}
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl">
          {announcement.title}
        </h1>
        <span aria-hidden className="mt-4 flex h-1.5 gap-0.5">
          <span className="w-10 -skew-x-12 bg-primary" />
          <span className="w-3 -skew-x-12 bg-brand-red" />
        </span>
        {/* Plain text: line breaks are kept, nothing is read as HTML. */}
        <div className="mt-5 max-w-prose leading-relaxed whitespace-pre-line wrap-anywhere">
          {announcement.content}
        </div>
      </article>
    </Card>
  );
}
