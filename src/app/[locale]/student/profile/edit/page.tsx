import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/load-error";
import { PhotoUploader } from "@/components/portal/photo-uploader";
import { ProfileForm } from "@/components/portal/profile-form";
import { PageHeading } from "@/components/ui/page-heading";
import { requireArea } from "@/lib/auth/session";
import { getMyProfile } from "@/lib/portal/queries";
import type { ProfileFormValues } from "@/lib/validation/student";
import { capitalizeName } from "@/lib/names";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Portal.profile");
  return { title: t("editTitle") };
}

export default async function Page() {
  await requireArea("student");
  const [t, profile] = await Promise.all([getTranslations("Portal.profile"), getMyProfile()]);
  if (!profile) return <LoadError module="Portal" />;

  const initialValues: ProfileFormValues = {
    fullName: capitalizeName(profile.fullName),
    phone: profile.phone ?? "",
    dateOfBirth: profile.dateOfBirth ?? "",
    gender: profile.gender ?? "",
    address: profile.address ?? "",
    emergencyContactName: profile.emergencyContactName ?? "",
    emergencyContactPhone: profile.emergencyContactPhone ?? "",
    nameWithInitials: profile.nameWithInitials ?? "",
    nationality: profile.nationality ?? "",
    whatsapp: profile.whatsapp ?? "",
    city: profile.city ?? "",
    district: profile.district ?? "",
    postalCode: profile.postalCode ?? "",
    country: profile.country ?? "",
    emergencyContactRelationship: profile.emergencyContactRelationship ?? "",
    highestQualification: profile.highestQualification ?? "",
    institutionName: profile.institutionName ?? "",
    olYear: profile.olYear ? String(profile.olYear) : "",
    olResults: profile.olResults ?? "",
    alYear: profile.alYear ? String(profile.alYear) : "",
    alStream: profile.alStream ?? "",
    alResults: profile.alResults ?? "",
    degreeDetails: profile.degreeDetails ?? "",
    workExperience: profile.workExperience ?? "",
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <PageHeading title={t("editTitle")} description={t("editDescription")} />
      <PhotoUploader
        name={capitalizeName(profile.fullName)}
        version={profile.photoPath?.split("/").pop() ?? null}
      />
      <ProfileForm
        key={JSON.stringify(initialValues)}
        initialValues={initialValues}
        fixed={{
          email: profile.email,
          studentNumber: profile.studentNumber,
          level: profile.level,
        }}
      />
    </div>
  );
}
