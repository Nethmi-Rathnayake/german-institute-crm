import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/load-error";
import { PaymentDetail } from "@/components/payments/payment-detail";
import { ButtonLink } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { requireArea } from "@/lib/auth/session";
import { getPayment } from "@/lib/payments/queries";
import { capitalizeName } from "@/lib/names";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Payments");
  return { title: t("detailTitle") };
}

export default async function Page({ params }: PageProps<"/[locale]/admin/payments/[id]">) {
  await requireArea("admin");
  const [t, { id }] = await Promise.all([getTranslations("Payments"), params]);
  const payment = await getPayment(id);
  if (payment === undefined) return <LoadError module="Payments" />;
  if (!payment) notFound();

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title={t("detailTitle")}
        description={`${capitalizeName(payment.student.fullName)} · ${payment.student.studentNumber}`}
        actions={
          <ButtonLink href="/admin/payments" variant="secondary">
            <ArrowLeft aria-hidden className="size-4" />
            {t("backToList")}
          </ButtonLink>
        }
      />
      <PaymentDetail payment={payment} />
    </div>
  );
}
