import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { Announcement } from "@/lib/announcements/types";
import { capitalizeName } from "@/lib/names";
import { AnnouncementActions } from "./announcement-actions";
import { AnnouncementStatusBadge } from "./announcement-status-badge";
import { useAnnouncementFormats } from "./use-announcement-formats";

/** Status, who wrote and changed it when, and the actions that change its status. */
export function AnnouncementDetails({ announcement }: { announcement: Announcement }) {
  const t = useTranslations("Announcements");
  const formats = useAnnouncementFormats();
  const atBy = (time: string, name: string | null) =>
    t("meta.atBy", {
      date: formats.time(time),
      name: name ? capitalizeName(name) : t("meta.formerAdmin"),
    });

  return (
    <Card>
      <CardHeader
        title={t("meta.title")}
        action={<AnnouncementStatusBadge status={announcement.status} />}
      />
      <CardContent className="flex flex-col gap-5">
        <dl className="grid gap-4 text-sm">
          <div>
            <dt className="text-muted">{t("meta.published")}</dt>
            <dd className="mt-0.5 font-medium">
              {announcement.publishedAt ? (
                formats.time(announcement.publishedAt)
              ) : (
                <span className="font-normal text-muted">{t("meta.notPublished")}</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted">{t("meta.created")}</dt>
            <dd className="mt-0.5 font-medium wrap-anywhere">
              {atBy(announcement.createdAt, announcement.createdBy)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">{t("meta.updated")}</dt>
            <dd className="mt-0.5 font-medium wrap-anywhere">
              {atBy(announcement.updatedAt, announcement.updatedBy)}
            </dd>
          </div>
        </dl>
        <AnnouncementActions
          id={announcement.id}
          title={announcement.title}
          status={announcement.status}
        />
      </CardContent>
    </Card>
  );
}
