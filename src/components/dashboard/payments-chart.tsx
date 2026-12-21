import { useFormatter, useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PAYMENT_STATUSES, type PaymentStatus } from "@/lib/domain";
import type { AdminOverview } from "@/lib/students/types";
import { ChartCard } from "./chart-card";

const colors = {
  pending: "var(--color-chart-pending)",
  confirmed: "var(--color-chart-confirmed)",
  rejected: "var(--color-chart-rejected)",
} as const;

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Room between two arcs, in the units of the drawing. */
const GAP = 2;

type PaymentsChartProps = {
  payments: AdminOverview["payments"];
  /** Defaults to the admins' texts. */
  title?: string;
  description?: string;
  empty?: string;
  /** Makes each status a link, such as to the list filtered by it. */
  getHref?: (status: PaymentStatus) => string;
};

/** Bank slips by status, as a ring with a list that gives the figures. */
export function PaymentsChart({ payments, title, description, empty, getHref }: PaymentsChartProps) {
  const t = useTranslations("Dashboard");
  const format = useFormatter();
  const total = PAYMENT_STATUSES.reduce((sum, status) => sum + payments[status], 0);
  const shown = PAYMENT_STATUSES.filter((status) => payments[status] > 0);
  const gap = shown.length > 1 ? GAP : 0;

  const sizeOf = (status: (typeof shown)[number]) => (payments[status] / total) * CIRCUMFERENCE;
  const arcs = shown.map((status, index) => ({
    status,
    start: shown.slice(0, index).reduce((sum, before) => sum + sizeOf(before), 0),
    length: Math.max(sizeOf(status) - gap, 0.5),
  }));
  const share = (count: number) =>
    format.number(total ? count / total : 0, { style: "percent", maximumFractionDigits: 0 });

  return (
    <ChartCard title={title ?? t("payments.title")} description={description ?? t("payments.description")}>
      <div className="donut flex flex-1 flex-col items-center justify-center gap-5 sm:flex-row lg:flex-col">
        <div className="relative size-40 shrink-0">
          <svg aria-hidden viewBox="0 0 140 140" className="size-full -rotate-90">
            <circle cx="70" cy="70" r={RADIUS} fill="none" strokeWidth="18" className="stroke-background" />
            {arcs.map(({ status, start, length }, index) => (
              <circle
                key={status}
                data-segment={status}
                cx="70"
                cy="70"
                r={RADIUS}
                fill="none"
                strokeWidth="18"
                stroke={colors[status]}
                strokeDasharray={`${length} ${CIRCUMFERENCE}`}
                strokeDashoffset={-start}
                style={{ "--enter-delay": `${index * 120}ms` } as CSSProperties}
                className="transition-opacity duration-200 motion-safe:animate-arc"
              >
                <title>{`${t(`payments.${status}`)}: ${payments[status]} (${share(payments[status])})`}</title>
              </circle>
            ))}
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl leading-none font-bold tabular-nums">{format.number(total)}</span>
            <span className="mt-1 text-xs text-muted">{t("payments.total")}</span>
          </span>
        </div>

        <ul className="flex w-full min-w-0 flex-col gap-1 sm:max-w-64 lg:max-w-none">
          {PAYMENT_STATUSES.map((status) => {
            const row = (
              <>
                <span
                  aria-hidden
                  className="h-3 w-4 shrink-0 [clip-path:polygon(25%_0,100%_0,75%_100%,0_100%)]"
                  style={{ backgroundColor: colors[status] }}
                />
                <span className="min-w-0 flex-1 truncate">{t(`payments.${status}`)}</span>
                <span className="font-semibold tabular-nums">{format.number(payments[status])}</span>
                <span className="w-10 text-right text-xs text-muted tabular-nums">
                  {share(payments[status])}
                </span>
              </>
            );
            const rowClasses = "flex items-center gap-2.5 rounded-sm px-2 py-1.5 text-sm";
            return (
              <li key={status}>
                {getHref ? (
                  <Link
                    href={getHref(status)}
                    data-row={status}
                    className={cn(rowClasses, "transition-colors hover:bg-background")}
                  >
                    {row}
                  </Link>
                ) : (
                  <div data-row={status} className={rowClasses}>
                    {row}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      {total === 0 && <p className="mt-3 text-center text-xs text-muted">{empty ?? t("payments.empty")}</p>}
    </ChartCard>
  );
}
