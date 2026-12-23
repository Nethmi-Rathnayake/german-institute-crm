import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AnnouncementArticle } from "@/components/announcements/announcement-article";
import { LoadError } from "@/components/load-error";
import { ButtonLink } from "@/components/ui/button";
import { getMyAnnouncement } from "@/lib/announcements/queries";
import { requireArea } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Announcements.mine");
  return { title: t("title") };
}

export default async function Page({ params }: PageProps<"/[locale]/student/announcements/[id]">) {
  await requireArea("student");
  const [t, { id }] = await Promise.all([getTranslations("Announcements.mine"), params]);
  const announcement = await getMyAnnouncement(id);
  if (announcement === undefined) return <LoadError module="Announcements" />;
  if (!announcement) notFound();

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div>
        <ButtonLink href="/student/announcements" variant="secondary" size="sm">
          <ArrowLeft aria-hidden className="size-4" />
          {t("back")}
        </ButtonLink>
      </div>
      <AnnouncementArticle announcement={announcement} />
    </div>
  );
}
