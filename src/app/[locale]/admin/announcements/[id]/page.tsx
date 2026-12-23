import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AnnouncementDetails } from "@/components/announcements/announcement-details";
import { AnnouncementForm } from "@/components/announcements/announcement-form";
import { LoadError } from "@/components/load-error";
import { ButtonLink } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { requireArea } from "@/lib/auth/session";
import { ANNOUNCEMENTS_PATH } from "@/lib/announcements/filters";
import { getAnnouncement } from "@/lib/announcements/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Announcements");
  return { title: t("editTitle") };
}

export default async function Page({ params }: PageProps<"/[locale]/admin/announcements/[id]">) {
  await requireArea("admin");
  const [t, { id }] = await Promise.all([getTranslations("Announcements"), params]);
  const announcement = await getAnnouncement(id);
  if (announcement === undefined) return <LoadError module="Announcements" />;
  if (!announcement) notFound();

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title={t("editTitle")}
        actions={
          <ButtonLink href={ANNOUNCEMENTS_PATH} variant="secondary">
            <ArrowLeft aria-hidden className="size-4" />
            {t("backToList")}
          </ButtonLink>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AnnouncementForm
            id={announcement.id}
            status={announcement.status}
            initialValues={{
              title: announcement.title,
              content: announcement.content,
              announcementDate: announcement.announcementDate,
            }}
          />
        </div>
        <AnnouncementDetails announcement={announcement} />
      </div>
    </div>
  );
}
