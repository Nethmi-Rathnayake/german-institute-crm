import { Pencil } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { LevelBadge } from "@/components/progress/level-badge";
import { StatusBadge } from "@/components/students/status-badge";
import { StudentAvatar } from "@/components/students/student-avatar";
import { ButtonLink } from "@/components/ui/button";
import { Detail, DetailCard } from "@/components/ui/detail-card";
import { INSTITUTE_TIME_ZONE } from "@/config/institute";
import { getPathname } from "@/i18n/navigation";
import type { MyProfile } from "@/lib/students/types";
import { getProfileCompletion } from "./profile-completion";
import { capitalizeName } from "@/lib/names";

/** The student's own details. Only the personal ones can be changed by them. */
export function ProfileView({ profile }: { profile: MyProfile }) {
  const t = useTranslations("Portal.profile");
  const tStudents = useTranslations("Students");
  const format = useFormatter();
  const locale = useLocale();
  const formatDate = (value: string | null) =>
    value && format.dateTime(new Date(value), { dateStyle: "long", timeZone: "UTC" });
  const { missing } = getProfileCompletion(profile);

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-5 rounded-md bg-navy p-5 text-white sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <StudentAvatar
            name={capitalizeName(profile.fullName)}
            large
            photoSrc={
              profile.photoPath
                ? `${getPathname({ href: "/student/profile/photo", locale })}?v=${encodeURIComponent(
                    profile.photoPath.split("/").pop() ?? "",
                  )}`
                : undefined
            }
          />
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight wrap-anywhere sm:text-2xl">
              {capitalizeName(profile.fullName)}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <span className="font-semibold tabular-nums">{profile.studentNumber}</span>
              <StatusBadge status={profile.status} />
            </div>
            <p className="mt-2 text-sm text-white/85 wrap-anywhere">{profile.email}</p>
          </div>
        </div>
        <ButtonLink href="/student/profile/edit" variant="inverted">
          <Pencil aria-hidden className="size-4" />
          {t("edit")}
        </ButtonLink>
      </section>

      {missing.length > 0 && (
        <p role="note" className="rounded-md border border-border bg-primary-soft p-3 text-sm">
          {t("missing", {
            fields: missing.map((field) => tStudents(`fields.${field}`)).join(", "),
          })}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <DetailCard title={t("personal")}>
          <Detail label={tStudents("fields.fullName")}>{capitalizeName(profile.fullName)}</Detail>
          <Detail label={t("fields.nameWithInitials")}>{profile.nameWithInitials}</Detail>
          <Detail label={tStudents("fields.dateOfBirth")}>{formatDate(profile.dateOfBirth)}</Detail>
          <Detail label={tStudents("fields.gender")}>
            {profile.gender && tStudents(`gender.${profile.gender}`)}
          </Detail>
          <Detail label={t("fields.nationality")}>{profile.nationality}</Detail>
          <Detail label={tStudents("fields.email")}>{profile.email}</Detail>
          <Detail label={tStudents("fields.phone")}>{profile.phone}</Detail>
          <Detail label={t("fields.whatsapp")}>{profile.whatsapp}</Detail>
        </DetailCard>
        <DetailCard title={t("address")}>
          <div className="sm:col-span-2">
            <Detail label={t("fields.permanentAddress")}>{profile.address}</Detail>
          </div>
          <Detail label={t("fields.city")}>{profile.city}</Detail>
          <Detail label={t("fields.district")}>{profile.district}</Detail>
          <Detail label={t("fields.postalCode")}>{profile.postalCode}</Detail>
          <Detail label={t("fields.country")}>{profile.country}</Detail>
        </DetailCard>
        <DetailCard title={t("emergency")}>
          <Detail label={tStudents("fields.emergencyContactName")}>
            {profile.emergencyContactName}
          </Detail>
          <Detail label={t("fields.emergencyContactRelationship")}>
            {profile.emergencyContactRelationship}
          </Detail>
          <Detail label={tStudents("fields.emergencyContactPhone")}>
            {profile.emergencyContactPhone}
          </Detail>
        </DetailCard>
        <DetailCard title={t("academic")}>
          <Detail label={t("fields.highestQualification")}>{profile.highestQualification}</Detail>
          <Detail label={t("fields.institutionName")}>{profile.institutionName}</Detail>
          <Detail label={t("fields.olYear")}>{profile.olYear}</Detail>
          <Detail label={t("fields.olResults")}>{profile.olResults}</Detail>
          <Detail label={t("fields.alYear")}>{profile.alYear}</Detail>
          <Detail label={t("fields.alStream")}>{profile.alStream}</Detail>
          <div className="sm:col-span-2">
            <Detail label={t("fields.alResults")}>{profile.alResults}</Detail>
          </div>
          <div className="sm:col-span-2">
            <Detail label={t("fields.degreeDetails")}>
              {profile.degreeDetails && (
                <span className="font-medium whitespace-pre-line">{profile.degreeDetails}</span>
              )}
            </Detail>
          </div>
          <div className="sm:col-span-2">
            <Detail label={t("fields.workExperience")}>
              {profile.workExperience && (
                <span className="font-medium whitespace-pre-line">{profile.workExperience}</span>
              )}
            </Detail>
          </div>
        </DetailCard>
        <DetailCard title={t("account")}>
          <Detail label={tStudents("fields.studentNumber")}>{profile.studentNumber}</Detail>
          <Detail label={tStudents("fields.status")}>
            {tStudents(`status.${profile.status}`)}
          </Detail>
          <Detail label={tStudents("columns.level")}>
            <LevelBadge level={profile.level} />
          </Detail>
          <Detail label={tStudents("fields.registered")}>
            {format.dateTime(new Date(profile.registeredAt), {
              dateStyle: "long",
              timeZone: INSTITUTE_TIME_ZONE,
            })}
          </Detail>
          <Detail label={tStudents("fields.enrollmentDate")}>
            {formatDate(profile.enrollmentDate)}
          </Detail>
          <div className="sm:col-span-2">
            <p className="text-xs text-muted">{t("adminFields")}</p>
          </div>
        </DetailCard>
      </div>
    </div>
  );
}
