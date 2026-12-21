import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/loading-state";

function LoadingLabel() {
  const t = useTranslations("Layout");
  return (
    <p role="status" className="sr-only">
      {t("loading")}
    </p>
  );
}

export function ListSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <LoadingLabel />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-26" />
        ))}
      </div>
      <Skeleton className="h-28" />
      <Skeleton className="h-128" />
    </div>
  );
}

export function ListPageSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-16 max-w-md" />
      <ListSkeleton />
    </div>
  );
}

/** For details pages and forms. */
export function DetailsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <LoadingLabel />
      <Skeleton className="h-40" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}
