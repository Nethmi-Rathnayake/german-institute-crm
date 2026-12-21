"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

type DropdownProps = {
  /** Accessible name of the button. */
  label: string;
  trigger: ReactNode;
  triggerClassName?: string;
  /** Buttons that should close the panel need `data-closes-menu`; links do anyway. */
  children: ReactNode;
};

/** Button that opens a small panel below it, aligned to its right edge. */
export function Dropdown({ label, trigger, triggerClassName, children }: DropdownProps) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Next.js keeps visited pages alive, so close when leaving.
  useLayoutEffect(() => () => setIsOpen(false), []);

  function handlePanelClick(event: MouseEvent) {
    const target = event.target as Element;
    if (target.closest("a")) setIsOpen(false);
    if (target.closest("[data-closes-menu]")) {
      setIsOpen(false);
      // A dialog opened by the item returns the focus here when it closes.
      buttonRef.current?.focus();
    }
  }

  return (
    <div
      ref={rootRef}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) setIsOpen(false);
      }}
      className="relative"
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex h-11 min-w-11 items-center justify-center rounded-sm transition-colors hover:bg-primary-soft",
          triggerClassName,
        )}
      >
        {trigger}
      </button>
      <div
        id={panelId}
        hidden={!isOpen}
        onClick={handlePanelClick}
        className="absolute top-full right-0 z-10 mt-2 w-64 rounded-md border border-border bg-surface shadow-md"
      >
        {children}
      </div>
    </div>
  );
}
