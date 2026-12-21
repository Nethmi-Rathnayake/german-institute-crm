import { CreditCard, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { LoadError } from "@/components/load-error";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import {
  hasPaymentFilters,
  PAGE_SIZE,
  PAYMENTS_PATH,
  toPaymentQuery,
  type PaymentFilters as Filters,
} from "@/lib/payments/filters";
import { getPayments } from "@/lib/payments/queries";
import type { PaymentList as PaymentListData } from "@/lib/payments/types";
import { PaymentFilters } from "./payment-filters";
import { PaymentStatusTabs } from "./payment-status-tabs";
import { PaymentTable } from "./payment-table";

export async function PaymentList({ filters }: { filters: Filters }) {
  const list = await getPayments(filters);
  return list ? <Content list={list} filters={filters} /> : <LoadError module="Payments" />;
}

function Content({ list, filters }: { list: PaymentListData; filters: Filters }) {
  const t = useTranslations("Payments");

  return (
    <div className="flex flex-col gap-4">
      <PaymentFilters filters={filters} />
      <Card>
        <div className="px-4 pt-1">
          <PaymentStatusTabs filters={filters} pending={list.pending} />
        </div>
        {list.items.length > 0 ? (
          <>
            <PaymentTable payments={list.items} />
            <Pagination
              page={list.page}
              pageSize={PAGE_SIZE}
              matches={list.matches}
              getHref={(page) => `${PAYMENTS_PATH}${toPaymentQuery({ ...filters, page })}`}
            />
          </>
        ) : hasPaymentFilters(filters) ? (
          <EmptyState
            icon={SearchX}
            title={t("noMatches.title")}
            description={t("noMatches.description")}
            action={
              <ButtonLink href={PAYMENTS_PATH} variant="secondary">
                {t("filters.reset")}
              </ButtonLink>
            }
          />
        ) : (
          <EmptyState
            icon={CreditCard}
            title={t("empty.title")}
            description={t("empty.description")}
          />
        )}
      </Card>
    </div>
  );
}

/** The payments of one student, on their admin profile. */
export async function StudentPayments({ studentId }: { studentId: string }) {
  const list = await getPayments({ search: "", status: "", page: 1 }, studentId);
  return <StudentPaymentsCard list={list} />;
}

function StudentPaymentsCard({ list }: { list: PaymentListData | null }) {
  const t = useTranslations("Payments");
  return (
    <Card>
      <h2 className="border-b border-border px-5 py-4 font-semibold">{t("studentHistory")}</h2>
      {!list ? (
        <p role="alert" className="p-5 text-sm text-danger">
          {t("error.description")}
        </p>
      ) : list.items.length > 0 ? (
        <PaymentTable payments={list.items} showStudent={false} />
      ) : (
        <EmptyState icon={CreditCard} title={t("noPaymentsYet")} />
      )}
    </Card>
  );
}
