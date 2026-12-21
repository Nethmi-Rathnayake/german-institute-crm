import type { ReactNode } from "react";
import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/cn";

// Grows from the left once the heading is scrolled into view (Reveal sets data-reveal).
const stripeClasses =
  "h-1.5 origin-left -skew-x-[30deg] motion-safe:transition-transform motion-safe:duration-700 ease-smooth motion-safe:in-data-[reveal=hidden]:scale-x-0";

/**
 * A homepage section heading. Its slanted stripe repeats the diagonal of the hero,
 * with a touch of the logo's red.
 */
export function SectionHeading({
  children,
  intro,
  inverted = false,
  centered = false,
  className,
}: {
  children: ReactNode;
  intro?: ReactNode;
  /** On a dark background. */
  inverted?: boolean;
  centered?: boolean;
  className?: string;
}) {
  return (
    <Reveal className={cn("flex flex-col", centered && "items-center text-center", className)}>
      <span aria-hidden className="flex gap-1.5 pl-1">
        <span className={cn(stripeClasses, "w-10", inverted ? "bg-white" : "bg-primary")} />
        <span className={cn(stripeClasses, "w-3 bg-brand-red motion-safe:delay-300")} />
      </span>
      <h2
        className={cn(
          "mt-4 text-2xl font-bold tracking-tight sm:text-3xl",
          inverted && "text-white sm:text-4xl",
        )}
      >
        {children}
      </h2>
      {intro && (
        <p className={cn("mt-4 max-w-2xl sm:text-lg", inverted ? "text-white/80" : "text-muted")}>
          {intro}
        </p>
      )}
    </Reveal>
  );
}
