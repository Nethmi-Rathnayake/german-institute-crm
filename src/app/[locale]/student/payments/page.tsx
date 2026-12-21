import { Upload } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/load-error";
import { MyPayments } from "@/components/payments/my-payments";
import { getPageMetadata } from "@/components/placeholder-page";
import { ButtonLink } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { requireArea } from "@/lib/auth/session";
import { getMyPayments } from "@/lib/payments/queries";

export const generateMetadata = () => getPageMetadata("student.payments");

export default async function Page() {
  await requireArea("student");
  const [t, payments] = await Promise.all([getTranslations("Payments.mine"), getMyPayments()]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title={t("title")}
        description={t("description")}
        actions={
          <ButtonLink href="/student/payments/new">
            <Upload aria-hidden className="size-4" />
            {t("upload")}
          </ButtonLink>
        }
      />
      {payments ? <MyPayments payments={payments} /> : <LoadError module="Payments" />}
    </div>
  );
}
