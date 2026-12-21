"use client";

import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input, Select } from "@/components/ui/input";
import { useFilterForm } from "@/components/ui/use-filter-form";
import { getPathname } from "@/i18n/navigation";
import { STUDENT_STATUSES } from "@/lib/domain";
import {
  hasFilters,
  parseFilters,
  SORT_COLUMNS,
  toQuery,
  type StudentFilters as Filters,
  type StudentListPath,
} from "@/lib/students/filters";
import type { Level } from "@/lib/students/types";
import { useLevelName } from "@/components/progress/use-level-name";

type StudentFiltersProps = {
  filters: Filters;
  levels: Level[];
  /** The student list or the progress list. */
  path: StudentListPath;
};

/** Puts the filters in the address. The database then does the filtering. */
export function StudentFilters({ filters, levels, path }: StudentFiltersProps) {
  const t = useTranslations("Students");
  const levelName = useLevelName();
  const locale = useLocale();
  const { formRef, isPending, apply } = useFilterForm(
    filters,
    (values) => `${path}${toQuery(parseFilters(values))}`,
  );

  return (
    <form
      ref={formRef}
      role="search"
      aria-label={t("filters.title")}
      // Also works before JavaScript has loaded.
      action={getPathname({ href: path, locale })}
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      className="grid grid-cols-2 items-end gap-3 rounded-md border border-border bg-surface p-4 lg:grid-cols-4 xl:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))_auto]"
    >
      {/* Status and level share a row even on phones, to keep the list in sight. */}
      <div className="col-span-2 lg:col-span-4 xl:col-span-1">
        <FormField label={t("filters.search")}>
          {(control) => (
            <Input
              type="search"
              name="search"
              icon={Search}
              maxLength={100}
              autoComplete="off"
              placeholder={t("filters.searchPlaceholder")}
              defaultValue={filters.search}
              {...control}
            />
          )}
        </FormField>
      </div>
      <FormField label={t("filters.status")}>
        {(control) => (
          <Select name="status" defaultValue={filters.status} onChange={apply} {...control}>
            <option value="">{t("filters.allStatuses")}</option>
            {STUDENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`status.${status}`)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField label={t("filters.level")}>
        {(control) => (
          <Select name="level" defaultValue={filters.level} onChange={apply} {...control}>
            <option value="">{t("filters.allLevels")}</option>
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.code} – {levelName(level)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      {/* The table headings take over this job on large screens. */}
      <div className="col-span-2 sm:col-span-1 xl:hidden">
        <FormField label={t("filters.sort")}>
          {(control) => (
            <Select name="sort" defaultValue={filters.sort} onChange={apply} {...control}>
              {SORT_COLUMNS.flatMap((column) =>
                (["ascending", "descending"] as const).map((direction) => (
                  <option
                    key={column + direction}
                    value={direction === "descending" ? `-${column}` : column}
                  >
                    {t(`sort.${column}.${direction}`)}
                  </option>
                )),
              )}
            </Select>
          )}
        </FormField>
      </div>
      <div className="col-span-2 flex gap-2 sm:col-span-1">
        <Button type="submit" variant="accent" loading={isPending} className="grow">
          {t("filters.apply")}
        </Button>
        {hasFilters(filters) && (
          <ButtonLink href={`${path}${toQuery({ sort: filters.sort })}`} variant="secondary">
            {t("filters.reset")}
          </ButtonLink>
        )}
      </div>
    </form>
  );
}
