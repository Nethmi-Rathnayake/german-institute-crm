import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PAYMENT_STATUSES, type PaymentStatus } from "@/lib/domain";
import { PAYMENTS_PATH, toPaymentQuery, type PaymentFilters } from "@/lib/payments/filters";

type PaymentStatusTabsProps = {
  filters: PaymentFilters;
  /** All pending payments, whatever the filters. */
  pending: number;
};

/** One tap to the payments of one status. Keeps the search, starts at page 1. */
export function PaymentStatusTabs({ filters, pending }: PaymentStatusTabsProps) {
  const t = useTranslations("Payments");
  const format = useFormatter();
  const tabs: { status: PaymentStatus | ""; label: string }[] = [
    { status: "", label: t("filters.allStatuses") },
    ...PAYMENT_STATUSES.map((status) => ({ status, label: t(`status.${status}`) })),
  ];

  return (
    <nav aria-label={t("filters.status")}>
      {/* On phones the four tabs share the width, so that none is cut off. */}
      <ul className="grid grid-cols-4 border-b border-border sm:flex sm:gap-1">
        {tabs.map(({ status, label }) => {
          const isCurrent = filters.status === status;
          return (
            <li key={status || "all"}>
              <Link
                href={`${PAYMENTS_PATH}${toPaymentQuery({ ...filters, status, page: 1 })}`}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-full flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 border-b-2 px-1 py-2.5 text-center text-xs font-semibold transition-colors sm:px-3 sm:text-sm",
                  isCurrent
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:border-border hover:text-foreground",
                )}
              >
                {label}
                {status === "pending" && pending > 0 && (
                  <span className="rounded-sm bg-warning-soft px-1.5 py-0.5 text-xs text-warning tabular-nums">
                    {format.number(pending)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
