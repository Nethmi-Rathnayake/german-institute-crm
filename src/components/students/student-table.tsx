import { useTranslations } from "next-intl";
import { LevelBadge } from "@/components/progress/level-badge";
import { DataTable } from "@/components/ui/data-table";
import { Link } from "@/i18n/navigation";
import {
  STUDENTS_PATH,
  toQuery,
  type SortColumn,
  type StudentFilters,
} from "@/lib/students/filters";
import type { StudentListItem } from "@/lib/students/types";
import { StatusBadge } from "./status-badge";
import { StudentActions } from "./student-actions";
import { StudentAvatar } from "./student-avatar";
import { capitalizeName } from "@/lib/names";

type StudentTableProps = { students: StudentListItem[]; filters: StudentFilters };

export function StudentTable({ students, filters }: StudentTableProps) {
  const t = useTranslations("Students");

  return (
    <DataTable<StudentListItem, SortColumn>
      label={t("list")}
      items={students}
      sorting={{
        current: filters.sort,
        getHref: (sort) => `${STUDENTS_PATH}${toQuery({ ...filters, sort, page: 1 })}`,
      }}
      title={{
        label: t("columns.name"),
        sort: "name",
        cell: (student) => (
          <Link
            href={`/admin/students/${student.id}`}
            className="flex items-center gap-3 font-semibold hover:text-primary hover:underline"
          >
            <StudentAvatar name={student.fullName} />
            <span className="min-w-0">
              <span className="block wrap-anywhere">{capitalizeName(student.fullName)}</span>
              <span className="block text-xs font-normal text-muted tabular-nums">
                {student.studentNumber}
              </span>
            </span>
          </Link>
        ),
      }}
      columns={[
        { label: t("columns.email"), cell: (student) => student.email },
        {
          label: t("columns.phone"),
          width: "w-36",
          cell: (student) => (
            <span className="tabular-nums">{student.phone ?? t("none")}</span>
          ),
        },
        {
          label: t("columns.level"),
          sort: "level",
          width: "w-44",
          cell: (student) => <LevelBadge level={student.level} />,
        },
        {
          label: t("columns.status"),
          sort: "status",
          width: "w-28",
          cell: (student) => <StatusBadge status={student.status} />,
        },
      ]}
      actions={{
        label: t("columns.actions"),
        width: "w-24",
        cell: (student) => <StudentActions student={student} />,
      }}
    />
  );
}
