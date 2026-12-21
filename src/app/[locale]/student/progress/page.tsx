import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/load-error";
import { getPageMetadata } from "@/components/placeholder-page";
import { MyProgress } from "@/components/portal/my-progress";
import { PageHeading } from "@/components/ui/page-heading";
import { requireArea } from "@/lib/auth/session";
import { getMyProfile } from "@/lib/portal/queries";
import { getLevels } from "@/lib/students/queries";

export const generateMetadata = () => getPageMetadata("student.progress");

export default async function Page() {
  await requireArea("student");
  const [t, profile, levels] = await Promise.all([
    getTranslations("Portal.progress"),
    getMyProfile(),
    getLevels(),
  ]);
  if (!profile) return <LoadError module="Portal" />;

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title={t("title")} description={t("description")} />
      <MyProgress profile={profile} levels={levels} />
    </div>
  );
}
