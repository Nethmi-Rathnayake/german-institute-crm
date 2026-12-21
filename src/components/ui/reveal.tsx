"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

type RevealProps = {
  /** Milliseconds to wait, for staggering neighbouring items. */
  delay?: number;
  className?: string;
  children: ReactNode;
};

/**
 * Fades its content up when it is scrolled into view. The content is only
 * hidden once this runs, and only below the fold, so it stays visible without
 * JavaScript and never flickers on load. Styles are in globals.css.
 */
export function Reveal({ delay = 0, className, children }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || element.dataset.reveal === "visible") return;

    if (element.getBoundingClientRect().top < window.innerHeight) {
      element.dataset.reveal = "visible";
      return;
    }

    element.dataset.reveal = "hidden";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.dataset.reveal = "visible";
        observer.disconnect();
      },
      { threshold: 0.15 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}
