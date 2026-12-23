"use client";

import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { useFilterForm } from "@/components/ui/use-filter-form";
import { getPathname } from "@/i18n/navigation";
import {
  ANNOUNCEMENTS_PATH,
  hasAnnouncementFilters,
  parseAnnouncementFilters,
  toAnnouncementQuery,
  type AnnouncementFilters as Filters,
} from "@/lib/announcements/filters";

export function AnnouncementFilters({ filters }: { filters: Filters }) {
  const t = useTranslations("Announcements");
  const locale = useLocale();
  const { formRef, isPending, apply } = useFilterForm(
    filters,
    (values) => `${ANNOUNCEMENTS_PATH}${toAnnouncementQuery(parseAnnouncementFilters(values))}`,
  );

  return (
    <form
      ref={formRef}
      role="search"
      aria-label={t("filters.title")}
      action={getPathname({ href: ANNOUNCEMENTS_PATH, locale })}
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      className="grid items-end gap-3 rounded-md border border-border bg-surface p-4 sm:grid-cols-[minmax(0,1fr)_auto]"
    >
      <div>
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
      {/* The status is chosen with the tabs above the list; a search keeps it. */}
      <input type="hidden" name="status" value={filters.status} />
      <div className="flex gap-2">
        <Button type="submit" variant="accent" loading={isPending} className="grow">
          {t("filters.apply")}
        </Button>
        {hasAnnouncementFilters(filters) && (
          <ButtonLink href={ANNOUNCEMENTS_PATH} variant="secondary">
            {t("filters.reset")}
          </ButtonLink>
        )}
      </div>
    </form>
  );
}
