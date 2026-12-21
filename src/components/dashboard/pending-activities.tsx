import { ArrowRight, CircleCheck, GraduationCap, ReceiptText } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { usePaymentFormats } from "@/components/payments/use-payment-formats";
import { Notice } from "@/components/ui/notice";
import { Link } from "@/i18n/navigation";
import { getInitials } from "@/lib/initials";
import { PROGRESS_PATH } from "@/lib/students/filters";
import type { PaymentListItem } from "@/lib/payments/types";
import { ChartCard } from "./chart-card";
import { capitalizeName } from "@/lib/names";

/** How many waiting payments the card lists. */
export const PENDING_SHOWN = 5;

type PendingActivitiesProps = {
  /** All payments waiting for a decision. */
  pendingCount: number;
  /** The newest of them, or null if they could not be loaded. */
  payments: PaymentListItem[] | null;
  withoutLevel: number;
  /** For "2 hours ago". */
  now: Date;
  className?: string;
};

/** What waits for an admin: bank slips to check and students without a level. */
export function PendingActivities({ pendingCount, payments, withoutLevel, now, className }: PendingActivitiesProps) {
  const t = useTranslations("Dashboard.pending");
  const format = useFormatter();
  const formats = usePaymentFormats();
  const total = pendingCount + withoutLevel;

  return (
    <ChartCard
      className={className}
      title={t("title")}
      description={t("description")}
      action={
        <span
          className={
            total > 0
              ? "shrink-0 rounded-sm bg-warning-soft px-2 py-1 text-xs font-semibold text-warning tabular-nums"
              : "shrink-0 rounded-sm bg-success-soft px-2 py-1 text-xs font-semibold text-success"
          }
        >
          {total > 0 ? t("count", { count: total }) : t("none")}
        </span>
      }
    >
      {total === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
          <span className="grid size-12 place-items-center bg-success-soft text-success [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]">
            <CircleCheck aria-hidden className="size-6" />
          </span>
          <p className="font-semibold">{t("emptyTitle")}</p>
          <p className="text-sm text-muted">{t("emptyText")}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {pendingCount > 0 && (
            <div>
              <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
                <ReceiptText aria-hidden className="size-4 text-chart-pending" />
                {t("payments", { count: pendingCount })}
              </h3>
              {payments === null ? (
                <div className="mt-2">
                  <Notice tone="error">{t("error")}</Notice>
                </div>
              ) : (
                <ul className="mt-2 divide-y divide-border rounded-sm border border-border">
                  {payments.slice(0, PENDING_SHOWN).map((payment) => (
                    <li key={payment.id}>
                      <Link
                        href={`/admin/payments/${payment.id}`}
                        className="group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-background"
                      >
                        <span
                          aria-hidden
                          className="grid size-9 shrink-0 place-items-center bg-navy text-xs font-bold text-white [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]"
                        >
                          {getInitials(payment.student.fullName)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">
                            {capitalizeName(payment.student.fullName)}
                          </span>
                          <span className="block truncate text-xs text-muted">
                            <span className="max-sm:hidden">{payment.student.studentNumber} · </span>
                            <time dateTime={payment.submittedAt} title={formats.time(payment.submittedAt)}>
                              {format.relativeTime(new Date(payment.submittedAt), now)}
                            </time>
                          </span>
                        </span>
                        <span className="text-right text-sm font-semibold whitespace-nowrap tabular-nums">
                          {formats.amount(payment.amount, payment.currency)}
                        </span>
                        <span className="hidden items-center gap-1 text-xs font-semibold text-primary sm:flex">
                          {t("review")}
                          <ArrowRight
                            aria-hidden
                            className="size-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                          />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {pendingCount > PENDING_SHOWN && (
                <Link
                  href="/admin/payments?status=pending"
                  className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                >
                  {t("showAll", { count: pendingCount })}
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              )}
            </div>
          )}

          {withoutLevel > 0 && (
            <Link
              href={PROGRESS_PATH}
              className="group flex items-center gap-3 rounded-sm border border-primary/25 bg-primary-soft/60 px-3 py-2.5 transition-colors hover:border-primary/50"
            >
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center bg-primary text-white [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]"
              >
                <GraduationCap className="size-4.5" />
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="block font-semibold">{t("noLevel", { count: withoutLevel })}</span>
                <span className="block text-xs text-muted">{t("noLevelText")}</span>
              </span>
              <span className="hidden items-center gap-1 text-xs font-semibold text-primary sm:flex">
                {t("setLevel")}
                <ArrowRight
                  aria-hidden
                  className="size-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          )}
        </div>
      )}
    </ChartCard>
  );
}
