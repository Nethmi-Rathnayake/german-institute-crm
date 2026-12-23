import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Link } from "@/i18n/navigation";
import type { Announcement } from "@/lib/announcements/types";
import { AnnouncementStatusBadge } from "./announcement-status-badge";
import { useAnnouncementFormats } from "./use-announcement-formats";

/** Announcements for admins, each with a link to edit, publish or delete it. */
export function AnnouncementTable({ announcements }: { announcements: Announcement[] }) {
  const t = useTranslations("Announcements");
  const formats = useAnnouncementFormats();

  return (
    <DataTable<Announcement>
      label={t("list")}
      items={announcements}
      title={{
        label: t("columns.title"),
        cell: (announcement) => (
          <Link
            href={`/admin/announcements/${announcement.id}`}
            className="group block hover:text-primary"
          >
            <span className="block font-semibold wrap-anywhere group-hover:underline">
              {announcement.title}
            </span>
            <span className="mt-0.5 line-clamp-1 text-xs text-muted">{announcement.content}</span>
          </Link>
        ),
      }}
      columns={[
        {
          label: t("columns.date"),
          width: "w-40",
          cell: (announcement) => (
            <span className="tabular-nums">{formats.day(announcement.announcementDate)}</span>
          ),
        },
        {
          label: t("columns.status"),
          width: "w-32",
          cell: (announcement) => <AnnouncementStatusBadge status={announcement.status} />,
        },
        {
          label: t("columns.updated"),
          width: "w-44",
          cell: (announcement) => (
            <span className="text-muted tabular-nums">{formats.time(announcement.updatedAt)}</span>
          ),
        },
      ]}
      actions={{
        label: t("columns.actions"),
        width: "w-36",
        cell: (announcement) => (
          <ButtonLink
            href={`/admin/announcements/${announcement.id}`}
            variant="secondary"
            size="sm"
            aria-label={t("actions.editNamed", { title: announcement.title })}
          >
            <Pencil aria-hidden className="size-4" />
            {t("actions.edit")}
          </ButtonLink>
        ),
      }}
    />
  );
}
