import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AnnouncementForm } from "@/components/announcements/announcement-form";
import { PageHeading } from "@/components/ui/page-heading";
import { getToday } from "@/config/institute";
import { requireArea } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Announcements");
  return { title: t("newTitle") };
}

export default async function Page() {
  await requireArea("admin");
  const t = await getTranslations("Announcements");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <PageHeading title={t("newTitle")} />
      <AnnouncementForm
        id={null}
        status={null}
        initialValues={{ title: "", content: "", announcementDate: getToday() }}
      />
    </div>
  );
}
