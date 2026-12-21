"use client";

import { Eye, FileText } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { buttonClasses } from "@/components/ui/button";
import { getPathname } from "@/i18n/navigation";
import { formatSize, SlipViewer, type Slip } from "./slip-viewer";

/**
 * Shows an image slip in place, and every slip larger in a window on the page. The
 * address is our own route, which checks the user and only then links to storage.
 */
export function SlipPreview(slip: Slip) {
  const t = useTranslations("Payments");
  const format = useFormatter();
  const locale = useLocale();
  const isImage = slip.type?.startsWith("image/");

  return (
    <SlipViewer slip={slip}>
      {(open) => (
        <div className="flex flex-col gap-3">
          {isImage ? (
            <button
              type="button"
              onClick={open}
              aria-label={t("viewSlip")}
              className="group relative block cursor-zoom-in overflow-hidden rounded-sm border border-border bg-background"
            >
              {/* A signed storage link behind a redirect, which next/image cannot optimise. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getPathname({ href: slip.href, locale })}
                alt={t("slipAlt", { name: slip.name })}
                className="max-h-[32rem] w-full object-contain transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={open}
              className="flex items-center gap-3 rounded-sm border border-border bg-background p-4 text-left transition-colors hover:border-primary/40"
            >
              <FileText aria-hidden className="size-8 shrink-0 text-primary" strokeWidth={1.5} />
              <span className="text-sm text-muted">{t("pdfNote")}</span>
            </button>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="min-w-0 text-muted wrap-anywhere">
              {slip.name}
              {slip.size !== null &&
                ` · ${formatSize(slip.size, format)}`}
            </span>
            <button type="button" onClick={open} className={buttonClasses({ variant: "secondary", size: "sm" })}>
              <Eye aria-hidden className="size-4" />
              {t("viewSlip")}
            </button>
          </div>
        </div>
      )}
    </SlipViewer>
  );
}
