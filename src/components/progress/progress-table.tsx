import { Pencil } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { StatusBadge } from "@/components/students/status-badge";
import { StudentAvatar } from "@/components/students/student-avatar";
import { ButtonLink } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { INSTITUTE_TIME_ZONE } from "@/config/institute";
import { Link } from "@/i18n/navigation";
import {
  PROGRESS_PATH,
  toQuery,
  type SortColumn,
  type StudentFilters,
} from "@/lib/students/filters";
import type { StudentListItem } from "@/lib/students/types";
import { LevelBadge } from "./level-badge";
import { ProgressBar } from "./progress-bar";
import { capitalizeName } from "@/lib/names";

type ProgressTableProps = { students: StudentListItem[]; filters: StudentFilters };

/** Every student's level and progress, with a link to change them. */
export function ProgressTable({ students, filters }: ProgressTableProps) {
  const t = useTranslations("Progress");
  const format = useFormatter();

  return (
    <DataTable<StudentListItem, SortColumn>
      label={t("list")}
      items={students}
      sorting={{
        current: filters.sort,
        getHref: (sort) => `${PROGRESS_PATH}${toQuery({ ...filters, sort, page: 1 })}`,
      }}
      title={{
        label: t("columns.student"),
        sort: "name",
        cell: (student) => (
          <Link
            href={`/admin/students/${student.id}`}
            className="flex items-center gap-3 font-semibold hover:text-primary hover:underline"
          >
            <StudentAvatar name={student.fullName} />
            <span className="min-w-0">
              <span className="block wrap-anywhere">{capitalizeName(student.fullName)}</span>
              <span className="flex flex-wrap items-center gap-2 text-xs font-normal text-muted tabular-nums">
                {student.studentNumber}
                {student.status === "inactive" && <StatusBadge status={student.status} />}
              </span>
            </span>
          </Link>
        ),
      }}
      columns={[
        {
          label: t("columns.level"),
          sort: "level",
          width: "w-48",
          cell: (student) => <LevelBadge level={student.level} />,
        },
        {
          label: t("columns.progress"),
          sort: "progress",
          width: "w-52",
          cell: (student) => (
            <ProgressBar
              value={student.progress}
              label={t("progressOf", { name: capitalizeName(student.fullName) })}
            />
          ),
        },
        {
          label: t("columns.updated"),
          width: "w-40",
          cell: (student) =>
            student.progressUpdatedAt ? (
              <span className="text-muted">
                {format.dateTime(new Date(student.progressUpdatedAt), {
                  dateStyle: "medium",
                  timeZone: INSTITUTE_TIME_ZONE,
                })}
              </span>
            ) : (
              <span className="text-muted">{t("neverUpdated")}</span>
            ),
        },
      ]}
      actions={{
        label: t("columns.actions"),
        cell: (student) => (
          <ButtonLink
            href={`/admin/progress/${student.id}`}
            variant="secondary"
            size="sm"
            aria-label={t("updateFor", { name: capitalizeName(student.fullName) })}
          >
            <Pencil aria-hidden className="size-4" />
            {t("update")}
          </ButtonLink>
        ),
      }}
    />
  );
}
