import { ArrowRight, CalendarDays } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { MyAnnouncement } from "@/lib/announcements/types";
import { useAnnouncementFormats } from "./use-announcement-formats";

/** A published announcement with the start of its text and a link to read all of it. */
export function AnnouncementCard({ announcement }: { announcement: MyAnnouncement }) {
  const t = useTranslations("Announcements.mine");
  const formats = useAnnouncementFormats();

  return (
    <article className="flex h-full flex-col rounded-md border border-border bg-surface p-4 sm:p-5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
        <CalendarDays aria-hidden className="size-3.5" />
        <time dateTime={announcement.announcementDate}>
          {formats.day(announcement.announcementDate)}
        </time>
      </p>
      <h3 className="mt-2 font-semibold wrap-anywhere">{announcement.title}</h3>
      <p className="mt-1 line-clamp-3 flex-1 text-sm whitespace-pre-line text-muted wrap-anywhere">
        {announcement.content}
      </p>
      <Link
        href={`/student/announcements/${announcement.id}`}
        aria-label={t("readNamed", { title: announcement.title })}
        className="group mt-3 inline-flex items-center gap-1 self-start py-1 text-sm font-semibold text-primary hover:underline"
      >
        {t("readMore")}
        <ArrowRight
          aria-hidden
          className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
        />
      </Link>
    </article>
  );
}
