"use client";

import { Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { getPathname, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/cn";

const languageNames = { en: "English", de: "Deutsch" };

/**
 * Uses plain links on purpose. Next.js prefetches a `Link` on hover, while the
 * locale cookie still holds the old language. The proxy redirects that prefetch
 * back to the old language, and the click would then reuse the cached redirect.
 */
export function LocaleSwitcher({
  inverted = false,
  fullNames = false,
}: {
  inverted?: boolean;
  /** Show "English" instead of "EN" where there is room. */
  fullNames?: boolean;
}) {
  const t = useTranslations("Layout");
  const currentLocale = useLocale();
  const pathname = usePathname();

  return (
    <div
      role="group"
      aria-label={t("language")}
      className={cn("flex items-center gap-1 text-sm", inverted && "text-white")}
    >
      <Globe aria-hidden className="mr-1 size-4" />
      {routing.locales.map((locale) => (
        <a
          key={locale}
          href={getPathname({ href: pathname, locale, forcePrefix: true })}
          hrefLang={locale}
          aria-label={languageNames[locale]}
          title={languageNames[locale]}
          aria-current={locale === currentLocale ? "true" : undefined}
          className={cn(
            "rounded-sm px-1.5 py-1",
            inverted && "focus-visible:outline-white",
            locale === currentLocale
              ? "font-bold underline underline-offset-4"
              : "hover:underline",
          )}
        >
          {fullNames ? languageNames[locale] : locale.toUpperCase()}
        </a>
      ))}
    </div>
  );
}
