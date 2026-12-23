import { Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AnnouncementList } from "@/components/announcements/announcement-list";
import { getPageMetadata } from "@/components/placeholder-page";
import { ButtonLink } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { ListSkeleton } from "@/components/ui/page-skeletons";
import { requireArea } from "@/lib/auth/session";
import { ANNOUNCEMENTS_PATH, parseAnnouncementFilters } from "@/lib/announcements/filters";

export const generateMetadata = () => getPageMetadata("admin.announcements");

export default async function Page({ searchParams }: PageProps<"/[locale]/admin/announcements">) {
  await requireArea("admin");
  const [t, values] = await Promise.all([getTranslations("Announcements"), searchParams]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title={t("title")}
        description={t("description")}
        actions={
          <ButtonLink href={`${ANNOUNCEMENTS_PATH}/new`}>
            <Plus aria-hidden className="size-4" />
            {t("new")}
          </ButtonLink>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <AnnouncementList filters={parseAnnouncementFilters(values)} />
      </Suspense>
    </div>
  );
}
