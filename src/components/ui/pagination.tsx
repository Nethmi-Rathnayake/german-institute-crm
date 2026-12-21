import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";

type PaginationProps = {
  page: number;
  pageSize: number;
  /** Entries on all pages. */
  matches: number;
  getHref: (page: number) => string;
};

export function Pagination({ page, pageSize, matches, getHref }: PaginationProps) {
  const t = useTranslations("Pagination");
  const pages = Math.ceil(matches / pageSize);
  const from = (page - 1) * pageSize + 1;

  return (
    <nav
      aria-label={t("label")}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm"
    >
      <p className="text-muted">
        {t("shown", { from, to: Math.min(page * pageSize, matches), total: matches })}
      </p>
      {pages > 1 && (
        <div className="flex flex-wrap items-center gap-3">
          {page > 1 && (
            <ButtonLink href={getHref(page - 1)} rel="prev" variant="secondary" size="sm">
              {t("previous")}
            </ButtonLink>
          )}
          <p className="font-medium">{t("page", { page, pages })}</p>
          {page < pages && (
            <ButtonLink href={getHref(page + 1)} rel="next" variant="secondary" size="sm">
              {t("next")}
            </ButtonLink>
          )}
        </div>
      )}
    </nav>
  );
}
