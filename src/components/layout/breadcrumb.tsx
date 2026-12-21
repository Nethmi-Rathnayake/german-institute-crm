"use client";

import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { PageLink } from "@/config/navigation";
import { Link, usePathname } from "@/i18n/navigation";

/**
 * Area and current page, or the page it belongs to. The first page is the area's
 * dashboard.
 */
export function Breadcrumb({ area, pages }: { area: string; pages: PageLink[] }) {
  const t = useTranslations("Navigation");
  const tLayout = useTranslations("Layout");
  const pathname = usePathname();
  const current = pages.find(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  );

  return (
    <nav aria-label={tLayout("breadcrumb")} className="min-w-0">
      <ol className="flex items-center gap-2">
        <li className="hidden shrink-0 text-sm text-muted sm:block">
          <Link href={pages[0].href} className="py-1 hover:text-primary hover:underline">
            {area}
          </Link>
        </li>
        {current && (
          <li className="flex min-w-0 items-center gap-2">
            <ChevronRight aria-hidden className="hidden size-4 shrink-0 text-muted sm:block" />
            {current.href === pathname ? (
              <span aria-current="page" className="truncate font-semibold">
                {t(current.labelKey)}
              </span>
            ) : (
              <Link
                href={current.href}
                className="truncate py-1 font-semibold hover:text-primary hover:underline"
              >
                {t(current.labelKey)}
              </Link>
            )}
          </li>
        )}
      </ol>
    </nav>
  );
}
