import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ChartCard } from "./chart-card";

export type QuickAction = { href: string; icon: LucideIcon; title: string; text: string };

/** Links to the main pages of an area, each with a slanted icon tile. */
export function QuickActions({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions: QuickAction[];
}) {
  return (
    <ChartCard title={title} description={description}>
      <ul className="flex flex-col gap-2">
        {actions.map(({ href, icon: Icon, title: actionTitle, text }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex items-center gap-3 rounded-sm border border-border p-3 transition duration-200 ease-smooth hover:border-primary/40 hover:bg-background hover:shadow-sm"
            >
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center bg-navy text-white transition-colors [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)] group-hover:bg-primary"
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{actionTitle}</span>
                <span className="block text-xs text-muted">{text}</span>
              </span>
              <ArrowRight
                aria-hidden
                className="size-4 shrink-0 text-primary motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
              />
            </Link>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}
