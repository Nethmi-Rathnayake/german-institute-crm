import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { INSTITUTE_TIME_ZONE } from "@/config/institute";
import type { MyProfile } from "@/lib/students/types";
import { LevelBadge } from "./level-badge";
import { ProgressBar } from "./progress-bar";

type ProgressCardProps = {
  student: Pick<
    MyProfile,
    "level" | "progress" | "progressNote" | "progressUpdatedAt" | "progressUpdatedBy"
  >;
  /** A link to change it, for admins. */
  action?: ReactNode;
};

/** Current level and progress, as admins set them. The same for admins and students. */
export function ProgressCard({ student, action }: ProgressCardProps) {
  const t = useTranslations("Progress");
  const format = useFormatter();
  const { level } = student;

  return (
    <Card>
      <CardHeader title={t("cardTitle")} action={action} />
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-muted">{t("currentLevel")}</p>
            <p className="mt-1 text-lg font-semibold">
              <LevelBadge level={level} />
            </p>
            {level?.description && (
              <p className="mt-1 max-w-prose text-sm text-muted">{level.description}</p>
            )}
          </div>
        </div>
        {level && (
          <div>
            <p className="mb-1.5 text-sm text-muted">{t("progressInLevel", { level: level.code })}</p>
            <ProgressBar
              value={student.progress}
              label={t("progressInLevel", { level: level.code })}
              size="lg"
            />
          </div>
        )}
        {student.progressNote && (
          <blockquote className="border-l-4 border-primary bg-background px-3 py-2 text-sm whitespace-pre-line wrap-anywhere">
            {student.progressNote}
          </blockquote>
        )}
        <p className="text-xs text-muted">
          {student.progressUpdatedAt
            ? t(student.progressUpdatedBy ? "updatedAtBy" : "updatedAt", {
                date: format.dateTime(new Date(student.progressUpdatedAt), {
                  dateStyle: "long",
                  timeZone: INSTITUTE_TIME_ZONE,
                }),
                name: student.progressUpdatedBy ?? "",
              })
            : t("notUpdatedYet")}
        </p>
      </CardContent>
    </Card>
  );
}
