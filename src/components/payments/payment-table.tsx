import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Link } from "@/i18n/navigation";
import type { PaymentListItem } from "@/lib/payments/types";
import { PaymentStatusBadge } from "./payment-status-badge";
import { usePaymentFormats } from "./use-payment-formats";
import { capitalizeName } from "@/lib/names";

type PaymentTableProps = {
  payments: PaymentListItem[];
  /** Leave the student out where all payments are of the same one. */
  showStudent?: boolean;
};

/**
 * Payments for admins, each with a link to inspect the slip and decide. Each entry
 * is headed by the student, or by the date where all are of the same student.
 */
export function PaymentTable({ payments, showStudent = true }: PaymentTableProps) {
  const t = useTranslations("Payments");
  const formats = usePaymentFormats();

  const submitted: Column<PaymentListItem> = {
    label: t("columns.submitted"),
    width: showStudent ? "w-44" : undefined,
    cell: (payment) =>
      showStudent ? (
        <span className="tabular-nums">{formats.time(payment.submittedAt)}</span>
      ) : (
        <Link
          href={`/admin/payments/${payment.id}`}
          className="font-semibold tabular-nums hover:text-primary hover:underline"
        >
          {formats.time(payment.submittedAt)}
        </Link>
      ),
  };
  const student: Column<PaymentListItem> = {
    label: t("columns.student"),
    cell: (payment) => (
      <Link
        href={`/admin/payments/${payment.id}`}
        className="group block hover:text-primary"
      >
        <span className="block font-semibold wrap-anywhere group-hover:underline">
          {capitalizeName(payment.student.fullName)}
        </span>
        <span className="block text-xs text-muted tabular-nums">
          {payment.student.studentNumber}
        </span>
      </Link>
    ),
  };

  return (
    <DataTable<PaymentListItem>
      label={t("list")}
      items={payments}
      title={showStudent ? student : submitted}
      columns={[
        ...(showStudent ? [submitted] : []),
        {
          label: t("columns.amount"),
          width: "w-36",
          cell: (payment) => (
            <span className="font-semibold tabular-nums">
              {formats.amount(payment.amount, payment.currency)}
            </span>
          ),
        },
        {
          label: t("columns.reference"),
          width: "w-40",
          cell: (payment) => (
            <span className="tabular-nums wrap-anywhere">{payment.referenceNumber}</span>
          ),
        },
        {
          label: t("columns.status"),
          width: "w-32",
          cell: (payment) => <PaymentStatusBadge status={payment.status} />,
        },
        {
          label: t("columns.reviewed"),
          width: "w-48",
          cell: (payment) => (
            <span className="text-muted">
              {payment.reviewedAt
                ? `${formats.date(payment.reviewedAt)}${payment.reviewedBy ? ` · ${capitalizeName(payment.reviewedBy)}` : ""}`
                : t("notReviewed")}
            </span>
          ),
        },
      ]}
      actions={{
        label: t("columns.actions"),
        width: "w-32",
        cell: (payment) => (
          <ButtonLink
            href={`/admin/payments/${payment.id}`}
            variant={payment.status === "pending" ? "primary" : "secondary"}
            size="sm"
            aria-label={t("inspectFrom", {
              name: capitalizeName(payment.student.fullName),
              date: formats.date(payment.submittedAt),
            })}
          >
            <Eye aria-hidden className="size-4" />
            {t("inspect")}
          </ButtonLink>
        ),
      }}
    />
  );
}
