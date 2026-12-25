import { useTranslations } from "next-intl";
import { LevelBadge } from "@/components/progress/level-badge";
import { StatusBadge } from "@/components/students/status-badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Detail, DetailCard } from "@/components/ui/detail-card";
import { Link } from "@/i18n/navigation";
import type { PaymentDetail as PaymentDetailData } from "@/lib/payments/types";
import { PaymentStatusBadge } from "./payment-status-badge";
import { ReviewActions } from "./review-actions";
import { SlipPreview } from "./slip-preview";
import { usePaymentFormats } from "./use-payment-formats";
import { capitalizeName } from "@/lib/names";

const linkClasses = "inline-block py-0.5 text-primary hover:underline";

/** Everything an admin needs to decide: the slip, the figures, the student, the history. */
export function PaymentDetail({ payment }: { payment: PaymentDetailData }) {
  const t = useTranslations("Payments");
  const tStudents = useTranslations("Students");
  const formats = usePaymentFormats();
  const { student } = payment;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader title={t("slip")} />
          <CardContent>
            <SlipPreview
              href={`/admin/payments/${payment.id}/slip`}
              name={payment.slipName}
              type={payment.slipType}
              size={payment.slipSize}
            />
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader title={t("decision")} action={<PaymentStatusBadge status={payment.status} />} />
          <CardContent className="flex flex-col gap-4">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Detail label={t("fields.amount")}>
                <span className="text-lg font-bold tabular-nums">
                  {formats.amount(payment.amount, payment.currency)}
                </span>
              </Detail>
              <Detail label={t("fields.reference")}>
                {payment.referenceNumber && (
                  <span className="font-semibold tabular-nums wrap-anywhere">
                    {payment.referenceNumber}
                  </span>
                )}
              </Detail>
              <Detail label={t("fields.submitted")}>{formats.time(payment.submittedAt)}</Detail>
              <Detail label={t("fields.note")}>
                {payment.note && <span className="whitespace-pre-line">{payment.note}</span>}
              </Detail>
              <Detail label={t("fields.reviewed")}>
                {payment.reviewedAt &&
                  t("reviewedAtBy", {
                    date: formats.time(payment.reviewedAt),
                    name: payment.reviewedBy ? capitalizeName(payment.reviewedBy) : t("formerAdmin"),
                  })}
              </Detail>
              {payment.rejectionReason && (
                <div className="sm:col-span-2">
                  <Detail label={t("fields.rejectionReason")}>
                    <span className="text-danger">{payment.rejectionReason}</span>
                  </Detail>
                </div>
              )}
              {payment.replacesPaymentId && (
                <Detail label={t("fields.replaces")}>
                  <Link href={`/admin/payments/${payment.replacesPaymentId}`} className={linkClasses}>
                    {t("viewRejected")}
                  </Link>
                </Detail>
              )}
              {payment.replacedBy && (
                <Detail label={t("fields.replacedBy")}>
                  <Link href={`/admin/payments/${payment.replacedBy}`} className={linkClasses}>
                    {t("viewCorrection")}
                  </Link>
                </Detail>
              )}
            </dl>
            <ReviewActions id={payment.id} status={payment.status} />
          </CardContent>
        </Card>

        <DetailCard title={t("student")}>
          <Detail label={tStudents("fields.fullName")}>
            <Link href={`/admin/students/${student.id}`} className={linkClasses}>
              {capitalizeName(student.fullName)}
            </Link>
          </Detail>
          <Detail label={tStudents("fields.studentNumber")}>{student.studentNumber}</Detail>
          <Detail label={tStudents("fields.email")}>
            <a href={`mailto:${student.email}`} className={linkClasses}>
              {student.email}
            </a>
          </Detail>
          <Detail label={tStudents("fields.phone")}>{student.phone}</Detail>
          <Detail label={tStudents("fields.status")}>
            <StatusBadge status={student.status} />
          </Detail>
          <Detail label={tStudents("columns.level")}>
            <LevelBadge level={student.level} />
          </Detail>
        </DetailCard>

        <Card>
          <CardHeader title={t("history")} />
          <CardContent>
            <ol className="flex flex-col gap-3 text-sm">
              {payment.history.map((event, index) => (
                <li key={index} className="flex flex-wrap items-start gap-x-3 gap-y-1">
                  <PaymentStatusBadge status={event.status} />
                  <span className="min-w-0 flex-1">
                    <span className="block">
                      {t(`historyEvent.${event.status}`, {
                        name: event.by ? capitalizeName(event.by) : t("formerAccount"),
                      })}
                    </span>
                    <span className="block text-xs text-muted">{formats.time(event.at)}</span>
                    {event.rejectionReason && (
                      <span className="mt-1 block text-muted">“{event.rejectionReason}”</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
