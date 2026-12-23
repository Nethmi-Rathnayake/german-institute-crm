import { Megaphone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { AnnouncementCard } from "@/components/announcements/announcement-card";
import { LoadError } from "@/components/load-error";
import { getPageMetadata } from "@/components/placeholder-page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeading } from "@/components/ui/page-heading";
import { getMyAnnouncements } from "@/lib/announcements/queries";
import { requireArea } from "@/lib/auth/session";

export const generateMetadata = () => getPageMetadata("student.announcements");

export default async function Page() {
  await requireArea("student");
  const [t, announcements] = await Promise.all([
    getTranslations("Announcements.mine"),
    getMyAnnouncements(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title={t("title")} description={t("description")} />
      {!announcements ? (
        <LoadError module="Announcements" />
      ) : announcements.length === 0 ? (
        <Card>
          <EmptyState
            icon={Megaphone}
            title={t("empty.title")}
            description={t("empty.description")}
          />
        </Card>
      ) : (
        <ul aria-label={t("list")} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {announcements.map((announcement) => (
            <li key={announcement.id}>
              <AnnouncementCard announcement={announcement} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
