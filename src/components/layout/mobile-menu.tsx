"use client";

import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type MobileMenuProps = {
  /** Breakpoint from which the menu is hidden, e.g. "lg:hidden". */
  className: string;
  /** Shown on a white strip, next to the close button. */
  logo?: ReactNode;
  children: ReactNode;
};

/** Menu button and drawer for smaller screens. */
export function MobileMenu({ className, logo, children }: MobileMenuProps) {
  const t = useTranslations("Layout");
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Cache Components hides routes instead of unmounting them, so an open
  // dialog has to be closed explicitly when its layout is navigated away from.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    const target = event.target as Element;
    const isBackdrop = target === event.currentTarget;
    if (isBackdrop || target.closest("a")) event.currentTarget.close();
  }

  return (
    <div className={className}>
      <button
        type="button"
        aria-label={t("openMenu")}
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="flex size-11 items-center justify-center rounded-sm hover:bg-primary-soft"
      >
        <Menu aria-hidden className="size-6" />
      </button>
      <dialog
        ref={dialogRef}
        aria-label={t("mainNavigation")}
        onClick={handleClick}
        className="h-dvh max-h-none w-72 max-w-[85vw] bg-navy text-white backdrop:bg-navy/50"
      >
        <div className="flex min-h-full flex-col gap-6 p-4">
          <div
            className={cn(
              "-mx-4 -mt-4 flex items-center justify-between px-4 pt-4",
              !!logo && "bg-surface pb-4 text-navy",
            )}
          >
            {logo}
            <button
              type="button"
              aria-label={t("closeMenu")}
              onClick={() => dialogRef.current?.close()}
              className={cn(
                "ml-auto flex size-11 items-center justify-center rounded-sm",
                logo
                  ? "hover:bg-primary-soft"
                  : "hover:bg-white/10 focus-visible:outline-white",
              )}
            >
              <X aria-hidden className="size-6" />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </div>
  );
}
