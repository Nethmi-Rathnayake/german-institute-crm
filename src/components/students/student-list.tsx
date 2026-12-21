import { SearchX, UserCheck, Users, UserX } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatCard } from "@/components/dashboard/stat-card";
import { LoadError } from "@/components/load-error";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import {
  hasFilters,
  PAGE_SIZE,
  STUDENTS_PATH,
  toQuery,
  type StudentFilters as Filters,
  type StudentListPath,
} from "@/lib/students/filters";
import { getLevels, getStudents } from "@/lib/students/queries";
import type { Level, StudentList as StudentListData } from "@/lib/students/types";
import { ProgressTable } from "../progress/progress-table";
import { StudentFilters } from "./student-filters";
import { StudentTable } from "./student-table";

type StudentListProps = {
  filters: Filters;
  /** The student list, or the same students with their progress. */
  path: StudentListPath;
};

export async function StudentList({ filters, path }: StudentListProps) {
  const [list, levels] = await Promise.all([getStudents(filters), getLevels()]);
  return list && levels ? (
    <Content list={list} levels={levels} filters={filters} path={path} />
  ) : (
    <LoadError module="Students" />
  );
}

const cards = [
  { key: "total", icon: Users, query: "" },
  { key: "active", icon: UserCheck, query: "?status=active" },
  { key: "inactive", icon: UserX, query: "?status=inactive" },
] as const;

function Content({
  list,
  levels,
  filters,
  path,
}: StudentListProps & { list: StudentListData; levels: Level[] }) {
  const t = useTranslations("Students");

  return (
    <div className="flex flex-col gap-4">
      {path === STUDENTS_PATH && (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {cards.map(({ key, icon, query }) => (
            <StatCard
              key={key}
              href={`${path}${query}`}
              icon={icon}
              label={t(`stats.${key}`)}
              value={list[key]}
              note={t(`stats.${key}Note`)}
            />
          ))}
        </div>
      )}
      <StudentFilters filters={filters} levels={levels} path={path} />
      <Card>
        {list.items.length > 0 ? (
          <>
            {path === STUDENTS_PATH ? (
              <StudentTable students={list.items} filters={filters} />
            ) : (
              <ProgressTable students={list.items} filters={filters} />
            )}
            <Pagination
              page={list.page}
              pageSize={PAGE_SIZE}
              matches={list.matches}
              getHref={(page) => `${path}${toQuery({ ...filters, page })}`}
            />
          </>
        ) : hasFilters(filters) ? (
          <EmptyState
            icon={SearchX}
            title={t("noMatches.title")}
            description={t("noMatches.description")}
            action={
              <ButtonLink href={path} variant="secondary">
                {t("filters.reset")}
              </ButtonLink>
            }
          />
        ) : (
          <EmptyState icon={Users} title={t("empty.title")} description={t("empty.description")} />
        )}
      </Card>
    </div>
  );
}
