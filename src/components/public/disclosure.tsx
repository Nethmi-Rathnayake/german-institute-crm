import { Plus } from "lucide-react";
import type { ReactNode } from "react";

/**
 * A question that opens to show its answer. A native <details>, so it works
 * without JavaScript and with the keyboard; globals.css animates the height.
 */
export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="disclosure group rounded-md border border-border bg-surface transition-[border-color,box-shadow] duration-300 open:border-primary/40 open:shadow-md">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md p-4 font-semibold transition-colors hover:text-primary sm:px-5 [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center bg-primary-soft text-primary transition-colors duration-300 [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)] group-open:bg-primary group-open:text-white"
        >
          <Plus className="size-4 transition-transform duration-300 ease-smooth group-open:rotate-45" />
        </span>
      </summary>
      <div className="px-4 pb-5 leading-relaxed text-muted sm:px-5">{children}</div>
    </details>
  );
}
