import type { LucideIcon } from "lucide-react";
import { useFormatter } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type StatCardProps = {
  href: string;
  icon: LucideIcon;
  label: string;
  /** Already formatted if it is text. */
  value: number | string;
  note: string;
  /** Growth as a fraction. Leave it out without reliable earlier figures. */
  change?: number;
  /** Saves height on laptops. */
  compact?: boolean;
  /** Marks a figure that asks for action, such as payments waiting for a decision. */
  highlight?: boolean;
  /** Colours the card: a stripe on top and the icon on a slanted tile. */
  tone?: StatTone;
  /** The figure as a share of a whole, from 0 to 1, drawn as a thin bar. */
  share?: number;
};

const tones = {
  navy: { stripe: "before:bg-primary", tile: "bg-primary-soft text-primary", bar: "bg-primary" },
  success: { stripe: "before:bg-chart-confirmed", tile: "bg-success-soft text-success", bar: "bg-chart-confirmed" },
  danger: { stripe: "before:bg-brand-red", tile: "bg-danger-soft text-danger", bar: "bg-brand-red" },
  gold: { stripe: "before:bg-chart-pending", tile: "bg-warning-soft text-warning", bar: "bg-chart-pending" },
};
export type StatTone = keyof typeof tones;

export function StatCard({
  href,
  icon: Icon,
  label,
  value,
  note,
  change,
  compact = false,
  highlight = false,
  tone,
  share,
}: StatCardProps) {
  const format = useFormatter();

  return (
    <Link
      href={href}
      className={cn(
        "group flex h-full min-w-0 flex-col rounded-md border border-border bg-surface px-3 py-3 transition sm:px-4 duration-300 ease-smooth hover:border-primary/40 hover:shadow-md",
        compact && "short:px-3 short:py-2",
        highlight && "border-warning/50 bg-warning-soft/50",
        tone &&
          `relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-1 ${tones[tone].stripe}`,
      )}
    >
      <span
        className={cn(
          "flex items-start justify-between gap-1 text-[0.8125rem] leading-tight font-medium text-muted",
          compact && "short:text-xs",
        )}
      >
        <span className="min-w-0">{label}</span>
        {tone ? (
          <span
            aria-hidden
            className={cn(
              "grid size-9 shrink-0 place-items-center [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)] max-sm:hidden",
              tones[tone].tile,
            )}
          >
            <Icon className="size-4.5" />
          </span>
        ) : (
          <Icon aria-hidden className="size-4.5 shrink-0 text-primary max-sm:hidden" />
        )}
      </span>
      <span className={cn("pt-1 text-2xl leading-tight font-bold tracking-tight", tone ? "mt-1" : "mt-auto")}>
        {typeof value === "number" ? format.number(value) : value}
      </span>
      {/* Phones show only label and figure, so that the cards fit side by side. */}
      <span className="mt-0.5 flex min-h-5 flex-wrap items-center gap-x-1.5 text-xs text-muted max-sm:hidden">
        {change !== undefined && (
          <Badge tone="success">
            {format.number(change, { style: "percent", signDisplay: "always" })}
          </Badge>
        )}
        {note}
      </span>
      {tone && share !== undefined && (
        <span className="mt-auto flex items-center gap-2 pt-2 text-xs text-muted tabular-nums">
          <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-sm bg-background">
            <span
              className={cn("block h-full origin-left motion-safe:animate-grow-x", tones[tone].bar)}
              style={{ width: `${Math.round(share * 100)}%` }}
            />
          </span>
          {format.number(share, { style: "percent", maximumFractionDigits: 0 })}
        </span>
      )}
    </Link>
  );
}
