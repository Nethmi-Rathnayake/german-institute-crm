import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ChartCardProps = {
  title: string;
  description?: string;
  /** Beside the title, such as a count or a link. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Dashboard card whose title carries the slanted blue and red stripe of the logo. */
export function ChartCard({ title, description, action, className, children }: ChartCardProps) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-md border border-border bg-surface p-4 sm:p-5",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <span aria-hidden className="mt-1 flex h-4 shrink-0 gap-0.5">
            <span className="w-1.5 -skew-x-12 bg-primary" />
            <span className="w-1 -skew-x-12 bg-brand-red" />
          </span>
          <div className="min-w-0">
            <h2 className="leading-tight font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="mt-4 flex flex-1 flex-col">{children}</div>
    </section>
  );
}
