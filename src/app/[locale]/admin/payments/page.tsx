import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PaymentList } from "@/components/payments/payment-list";
import { getPageMetadata } from "@/components/placeholder-page";
import { PageHeading } from "@/components/ui/page-heading";
import { ListSkeleton } from "@/components/ui/page-skeletons";
import { requireArea } from "@/lib/auth/session";
import { parsePaymentFilters } from "@/lib/payments/filters";

export const generateMetadata = () => getPageMetadata("admin.payments");

export default async function Page({ searchParams }: PageProps<"/[locale]/admin/payments">) {
  await requireArea("admin");
  const [t, values] = await Promise.all([getTranslations("Payments"), searchParams]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title={t("title")} description={t("description")} />
      <Suspense fallback={<ListSkeleton />}>
        <PaymentList filters={parsePaymentFilters(values)} />
      </Suspense>
    </div>
  );
}
