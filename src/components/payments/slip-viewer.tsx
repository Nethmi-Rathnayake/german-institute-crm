"use client";

import { CircleAlert, ExternalLink, Eye, LoaderCircle, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { buttonClasses } from "@/components/ui/button";
import { getPathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** Small files in KB, so that they do not read "0 MB". */
export const formatSize = (bytes: number, format: ReturnType<typeof useFormatter>) =>
  bytes < 1024 * 1024
    ? `${format.number(Math.max(bytes / 1024, 1), { maximumFractionDigits: 0 })} KB`
    : `${format.number(bytes / 1024 / 1024, { maximumFractionDigits: 1 })} MB`;

export type Slip = {
  /** The route that answers with a short-lived link to the slip. */
  href: string;
  name: string;
  type: string | null;
  size: number | null;
  /** Replaces "Bank slip" when the viewer shows another kind of file. */
  title?: string;
  /** Replaces the description of an image for screen readers. */
  alt?: string;
};

type SlipViewerProps = {
  slip: Slip;
  /** What opens the viewer. Receives the function that opens it. */
  children: (open: () => void) => ReactNode;
};

/**
 * Shows a bank slip in a window on the page. The address is our own route, which
 * checks the user and only then sends the browser on to private storage.
 */
export function SlipViewer({ slip, children }: SlipViewerProps) {
  // Each opening asks for a fresh link, since one is valid for two minutes only.
  const [opened, setOpened] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {children(() => {
        setOpened((count) => count + 1);
        setIsOpen(true);
      })}
      {isOpen && <ViewerDialog key={opened} slip={slip} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function ViewerDialog({ slip, onClose }: { slip: Slip; onClose: () => void }) {
  const t = useTranslations("Payments");
  const format = useFormatter();
  const locale = useLocale();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const isImage = slip.type?.startsWith("image/") ?? false;
  const url = `${getPathname({ href: slip.href, locale })}?view=${attempt}`;

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const retry = () => {
    setState("loading");
    setAttempt((count) => count + 1);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A click on the dimmed backdrop lands on the dialog itself.
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-auto flex h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-5xl flex-col overflow-hidden rounded-md border border-border bg-surface p-0 text-foreground shadow-lg backdrop:bg-navy/70 motion-safe:animate-rise"
    >
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="truncate font-semibold">
            {slip.title ?? t("viewer.title")}
          </h2>
          <p className="truncate text-xs text-muted">
            {slip.name}
            {slip.size !== null &&
              ` · ${formatSize(slip.size, format)}`}
          </p>
        </div>
        {isImage && state === "ready" && (
          <button
            type="button"
            onClick={() => setIsZoomed((zoomed) => !zoomed)}
            className={cn(buttonClasses({ variant: "secondary", size: "sm" }), "max-sm:hidden")}
          >
            {isZoomed ? <ZoomOut aria-hidden className="size-4" /> : <ZoomIn aria-hidden className="size-4" />}
            {isZoomed ? t("viewer.fit") : t("viewer.actualSize")}
          </button>
        )}
        <a
          href={url}
          target="_blank"
          rel="noopener"
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          <ExternalLink aria-hidden className="size-4" />
          <span className="max-sm:sr-only">{t("viewer.newTab")}</span>
          <span className="sr-only"> {t("newTab")}</span>
        </a>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("viewer.close")}
          className="grid size-9 shrink-0 place-items-center rounded-sm text-muted transition-colors hover:bg-background hover:text-foreground"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 bg-background">
        {state === "loading" && (
          <p role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted">
            <LoaderCircle aria-hidden className="size-5 animate-spin" />
            {t("viewer.loading")}
          </p>
        )}
        {state === "failed" ? (
          <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <CircleAlert aria-hidden className="size-8 text-danger" />
            <p className="text-sm">{t("viewer.error")}</p>
            <button type="button" onClick={retry} className={buttonClasses({ variant: "secondary", size: "sm" })}>
              <RotateCcw aria-hidden className="size-4" />
              {t("viewer.retry")}
            </button>
          </div>
        ) : isImage ? (
          <div className={cn("h-full", isZoomed ? "overflow-auto" : "flex items-center justify-center p-4")}>
            {/* A signed storage link behind a redirect, which next/image cannot optimise. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={slip.alt ?? t("slipAlt", { name: slip.name })}
              onLoad={() => setState("ready")}
              onError={() => setState("failed")}
              onClick={() => setIsZoomed((zoomed) => !zoomed)}
              className={cn(
                "transition-opacity",
                state === "ready" ? "opacity-100" : "opacity-0",
                isZoomed ? "max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in object-contain",
              )}
            />
          </div>
        ) : (
          <div className="flex h-full flex-col">
            <iframe
              src={url}
              title={slip.alt ?? t("slipAlt", { name: slip.name })}
              onLoad={() => setState("ready")}
              className="min-h-0 w-full flex-1 border-0 bg-surface"
            />
            {/* Phones often cannot show a PDF inside a page. */}
            <p className="shrink-0 border-t border-border bg-surface px-4 py-2 text-xs text-muted">
              {t("viewer.pdfFallback")}
            </p>
          </div>
        )}
      </div>
    </dialog>
  );
}

/** A link-style button that opens the viewer, for lists rendered on the server. */
export function ViewSlipButton({ slip, label }: { slip: Slip; label: string }) {
  return (
    <SlipViewer slip={slip}>
      {(open) => (
        <button
          type="button"
          onClick={open}
          className="inline-flex items-center gap-1.5 py-1 text-left font-semibold text-primary hover:underline"
        >
          <Eye aria-hidden className="size-4 shrink-0" />
          {label}
        </button>
      )}
    </SlipViewer>
  );
}
