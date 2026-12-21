import { Pencil } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ProgressCard } from "@/components/progress/progress-card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Detail, DetailCard } from "@/components/ui/detail-card";
import { INSTITUTE_TIME_ZONE } from "@/config/institute";
import type { StudentRecord } from "@/lib/students/types";
import { StatusBadge } from "./status-badge";
import { StudentActions } from "./student-actions";
import { StudentAvatar } from "./student-avatar";
import { capitalizeName } from "@/lib/names";

const linkClasses = "inline-block py-0.5 text-primary hover:underline";

export function StudentProfile({
  student,
  payments,
}: {
  student: StudentRecord;
  /** The section with the student's payments. */
  payments: ReactNode;
}) {
  const t = useTranslations("Students");
  const format = useFormatter();
  // A plain date has no time zone, so it must not shift by one.
  const formatDate = (value: string | null) =>
    value && format.dateTime(new Date(value), { dateStyle: "long", timeZone: "UTC" });
  const formatTime = (value: string, timeStyle?: "short") =>
    format.dateTime(new Date(value), {
      dateStyle: "long",
      timeStyle,
      timeZone: INSTITUTE_TIME_ZONE,
    });

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-5 rounded-md bg-navy p-5 text-white lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <StudentAvatar name={student.fullName} large />
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight wrap-anywhere sm:text-2xl">
              {capitalizeName(student.fullName)}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <span className="font-semibold tabular-nums">{student.studentNumber}</span>
              <StatusBadge status={student.status} />
              <Badge tone={student.emailVerified ? "info" : "warning"}>
                {t(student.emailVerified ? "profile.verified" : "profile.unverified")}
              </Badge>
            </div>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/85">
              <span className="wrap-anywhere">{student.email}</span>
              {student.phone && <span>{student.phone}</span>}
              <span>
                {t("profile.registeredOn", { date: formatTime(student.registeredAt) })}
              </span>
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <ButtonLink href={`/admin/students/${student.id}/edit`} variant="inverted">
            <Pencil aria-hidden className="size-4" />
            {t("actions.edit")}
          </ButtonLink>
          <StudentActions student={student} isProfile />
        </div>
      </section>

      {student.status === "inactive" && (
        <p role="note" className="rounded-md border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
          {t("profile.inactiveNote")}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <DetailCard title={t("profile.personal")}>
          <Detail label={t("fields.email")}>
            <a href={`mailto:${student.email}`} className={linkClasses}>
              {student.email}
            </a>
          </Detail>
          <Detail label={t("fields.phone")}>
            {student.phone && (
              <a href={`tel:${student.phone}`} className={linkClasses}>
                {student.phone}
              </a>
            )}
          </Detail>
          <Detail label={t("fields.dateOfBirth")}>{formatDate(student.dateOfBirth)}</Detail>
          <Detail label={t("fields.gender")}>
            {student.gender && t(`gender.${student.gender}`)}
          </Detail>
          <Detail label={t("fields.address")}>{student.address}</Detail>
          <Detail label={t("fields.emergencyContactName")}>
            {student.emergencyContactName}
          </Detail>
          <Detail label={t("fields.emergencyContactPhone")}>
            {student.emergencyContactPhone && (
              <a href={`tel:${student.emergencyContactPhone}`} className={linkClasses}>
                {student.emergencyContactPhone}
              </a>
            )}
          </Detail>
        </DetailCard>
        <DetailCard title={t("profile.account")}>
          <Detail label={t("fields.studentNumber")}>{student.studentNumber}</Detail>
          <Detail label={t("fields.status")}>{t(`status.${student.status}`)}</Detail>
          <Detail label={t("fields.enrollmentDate")}>
            {formatDate(student.enrollmentDate)}
          </Detail>
          <Detail label={t("fields.registered")}>{formatTime(student.registeredAt)}</Detail>
          <Detail label={t("fields.lastLogin")}>
            {student.lastLoginAt
              ? formatTime(student.lastLoginAt, "short")
              : t("profile.neverLoggedIn")}
          </Detail>
        </DetailCard>
      </div>

      <ProgressCard
        student={student}
        action={
          <ButtonLink href={`/admin/progress/${student.id}`} variant="secondary" size="sm">
            <Pencil aria-hidden className="size-4" />
            {t("actions.progress")}
          </ButtonLink>
        }
      />

      {payments}

      <Card className="p-5">
        <h2 className="font-semibold">{t("profile.notes")}</h2>
        <p className="text-xs text-muted">{t("form.notesHint")}</p>
        <p className="mt-3 text-sm whitespace-pre-line wrap-anywhere">
          {student.notes ?? <span className="text-muted">{t("profile.noNotes")}</span>}
        </p>
      </Card>
    </div>
  );
}
