import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getPageMetadata } from "@/components/placeholder-page";
import { StudentList } from "@/components/students/student-list";
import { PageHeading } from "@/components/ui/page-heading";
import { ListSkeleton } from "@/components/ui/page-skeletons";
import { requireArea } from "@/lib/auth/session";
import { parseFilters, PROGRESS_PATH } from "@/lib/students/filters";

export const generateMetadata = () => getPageMetadata("admin.progress");

export default async function Page({ searchParams }: PageProps<"/[locale]/admin/progress">) {
  await requireArea("admin");
  const [t, values] = await Promise.all([getTranslations("Progress"), searchParams]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title={t("title")} description={t("description")} />
      <Suspense fallback={<ListSkeleton />}>
        <StudentList filters={parseFilters(values)} path={PROGRESS_PATH} />
      </Suspense>
    </div>
  );
}
