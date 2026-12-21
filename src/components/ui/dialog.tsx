"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type DialogProps = {
  title: string;
  /** For Escape. Not called while `busy`. */
  onClose: () => void;
  busy?: boolean;
  /** For forms with several columns. */
  wide?: boolean;
  children: ReactNode;
  /** Put the safe choice first: it receives the focus. */
  actions: ReactNode;
};

/** Modal dialog. Render it only while it is open. */
export function Dialog({
  title,
  onClose,
  busy = false,
  wide = false,
  children,
  actions,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-md border border-border bg-surface p-6 text-left text-foreground shadow-lg backdrop:bg-navy/50 motion-safe:animate-rise",
        wide ? "max-w-4xl" : "max-w-md",
      )}
    >
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>
      <div className="mt-2 flex flex-col gap-4 text-sm text-muted">{children}</div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">{actions}</div>
    </dialog>
  );
}
