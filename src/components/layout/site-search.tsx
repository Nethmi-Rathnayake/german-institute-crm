"use client";

import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { searchablePages, type PageLink } from "@/config/navigation";
import { Link } from "@/i18n/navigation";

type SiteSearchProps = {
  /** Defaults to the public pages. */
  pages?: PageLink[];
  className?: string;
};

/** Finds pages by name. It does not search page content. */
export function SiteSearch({ pages = searchablePages, className }: SiteSearchProps) {
  const t = useTranslations("Layout");
  const tNavigation = useTranslations("Navigation");
  const locale = useLocale();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const term = query.trim().toLocaleLowerCase(locale);
  const results = pages
    .map(({ href, labelKey }) => ({ href, label: tNavigation(labelKey) }))
    .filter(({ label }) => label.toLocaleLowerCase(locale).includes(term));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // Clicking the link also lets a surrounding mobile menu close itself.
    resultsRef.current?.querySelector("a")?.click();
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      onFocus={() => setIsOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
      className={className}
    >
      <div className="relative">
        <Input
          type="search"
          icon={Search}
          aria-label={t("searchLabel")}
          placeholder={t("searchPlaceholder")}
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setIsOpen(false);
          }}
        />
        {isOpen && term && (
          <div
            ref={resultsRef}
            // Keep focus in the input so the list stays open until the click lands.
            onMouseDown={(event) => event.preventDefault()}
            className="absolute inset-x-0 top-full z-10 mt-1 min-w-52 rounded-sm border border-border bg-surface py-1 text-sm text-foreground shadow-md"
          >
            {results.length > 0 ? (
              <ul>
                {results.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => {
                        setQuery("");
                        setIsOpen(false);
                      }}
                      className="block px-3 py-2.5 hover:bg-primary-soft focus-visible:outline-offset-0"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p role="status" className="px-3 py-2.5 text-muted">
                {t("searchEmpty")}
              </p>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
