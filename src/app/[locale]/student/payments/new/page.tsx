import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { LoadError } from "@/components/load-error";
import { PaymentSteps } from "@/components/payments/payment-steps";
import { PaymentForm } from "@/components/payments/payment-form";
import { PageHeading } from "@/components/ui/page-heading";
import { Notice } from "@/components/ui/notice";
import { requireArea } from "@/lib/auth/session";
import { getMyPayments } from "@/lib/payments/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Payments.form");
  return { title: t("pageTitle") };
}

export default async function Page({
  searchParams,
}: PageProps<"/[locale]/student/payments/new">) {
  await requireArea("student");
  const [t, { replaces: requested }] = await Promise.all([
    getTranslations("Payments.form"),
    searchParams,
  ]);

  // A correction must name one of the student's own rejected payments. The
  // database checks this again.
  const replacesId = z.uuid().safeParse(requested);
  let replaces: { id: string; amount: number; reason: string | null } | undefined;
  if (replacesId.success) {
    const payments = await getMyPayments();
    if (!payments) return <LoadError module="Payments" />;
    const rejected = payments.find(
      (payment) =>
        payment.id === replacesId.data && payment.status === "rejected" && !payment.replacedBy,
    );
    if (rejected) {
      replaces = { id: rejected.id, amount: rejected.amount, reason: rejected.rejectionReason };
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeading
        title={t(replaces ? "correctionTitle" : "pageTitle")}
        description={t("pageDescription")}
      />
      {replaces?.reason && (
        <Notice tone="error">{t("rejectedBecause", { reason: replaces.reason })}</Notice>
      )}
      {/* The steps sit beside the form on large screens, and below it on small ones. */}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <PaymentForm replaces={replaces} />
        <PaymentSteps stacked />
      </div>
    </div>
  );
}
