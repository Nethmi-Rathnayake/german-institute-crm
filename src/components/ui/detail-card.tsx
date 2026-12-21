import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "./card";

/** A fact in a `DetailCard`. Without children it says that nothing was given. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  const t = useTranslations("Layout");
  return (
    <div className="min-w-0">
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium wrap-anywhere">
        {children || <span className="font-normal text-muted">{t("notProvided")}</span>}
      </dd>
    </div>
  );
}

export function DetailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardContent>
        <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">{children}</dl>
      </CardContent>
    </Card>
  );
}
