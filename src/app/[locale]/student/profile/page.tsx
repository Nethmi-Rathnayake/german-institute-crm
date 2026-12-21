import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/load-error";
import { ProfileView } from "@/components/portal/profile-view";
import { requireArea } from "@/lib/auth/session";
import { getMyProfile } from "@/lib/portal/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Navigation");
  return { title: t("student.profile") };
}

export default async function Page() {
  await requireArea("student");
  const profile = await getMyProfile();
  if (!profile) return <LoadError module="Portal" />;
  return <ProfileView profile={profile} />;
}
