import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/loading-state";

export function StatisticsSkeleton() {
  const t = useTranslations("Layout");

  return (
    <>
      <p role="status" className="sr-only">
        {t("loading")}
      </p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-30" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-80" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-3 short:-my-3 short:gap-2">
      <Skeleton className="h-21 short:h-11" />
      <Skeleton className="h-11 short:h-9" />
      <StatisticsSkeleton />
    </div>
  );
}
