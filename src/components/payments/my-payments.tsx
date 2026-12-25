import { CreditCard, RotateCcw, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { MyPayment } from "@/lib/payments/types";
import { PaymentStatusBadge } from "./payment-status-badge";
import { ViewSlipButton } from "./slip-viewer";
import { usePaymentFormats } from "./use-payment-formats";

/** A student's own slips, newest first, with what happened to each. */
export function MyPayments({ payments }: { payments: MyPayment[] }) {
  const t = useTranslations("Payments");
  const formats = usePaymentFormats();

  if (payments.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={CreditCard}
          title={t("mine.empty.title")}
          description={t("mine.empty.description")}
          action={
            <ButtonLink href="/student/payments/new">
              <Upload aria-hidden className="size-4" />
              {t("mine.upload")}
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  return (
    <ul aria-label={t("mine.list")} className="flex flex-col gap-3">
      {payments.map((payment) => (
        <li key={payment.id}>
          <Card className="flex flex-col gap-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg font-bold tabular-nums">
                  {formats.amount(payment.amount, payment.currency)}
                </p>
                {payment.referenceNumber && (
                  <p className="text-sm font-medium wrap-anywhere">
                    {t("mine.reference", { reference: payment.referenceNumber })}
                  </p>
                )}
                <p className="text-sm text-muted">
                  {t("mine.submittedOn", { date: formats.time(payment.submittedAt) })}
                </p>
              </div>
              <PaymentStatusBadge status={payment.status} />
            </div>

            {payment.note && (
              <p className="text-sm whitespace-pre-line wrap-anywhere">{payment.note}</p>
            )}

            {payment.status === "confirmed" && payment.reviewedAt && (
              <p className="text-sm text-success">
                {t("mine.confirmedOn", { date: formats.date(payment.reviewedAt) })}
              </p>
            )}
            {payment.status === "pending" && (
              <p className="text-sm text-muted">{t("mine.pendingNote")}</p>
            )}
            {payment.status === "rejected" && (
              <div className="rounded-sm border border-danger/30 bg-danger-soft p-3 text-sm">
                <p className="font-semibold text-danger">
                  {t("mine.rejectedOn", { date: formats.date(payment.reviewedAt ?? payment.submittedAt) })}
                </p>
                <p className="mt-1 whitespace-pre-line wrap-anywhere">
                  {t("mine.reason", { reason: payment.rejectionReason ?? "" })}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <ViewSlipButton
                slip={{
                  href: `/student/payments/${payment.id}/slip`,
                  name: payment.slipName,
                  type: payment.slipType,
                  size: payment.slipSize,
                }}
                label={t("mine.viewSlip", { name: payment.slipName })}
              />
              {payment.replacesPaymentId && (
                <span className="text-muted">{t("mine.isCorrection")}</span>
              )}
              {payment.status === "rejected" &&
                (payment.replacedBy ? (
                  <span className="text-muted">{t("mine.corrected")}</span>
                ) : (
                  <ButtonLink
                    href={`/student/payments/new?replaces=${payment.id}`}
                    variant="secondary"
                    size="sm"
                  >
                    <RotateCcw aria-hidden className="size-4" />
                    {t("mine.uploadCorrected")}
                  </ButtonLink>
                ))}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
