import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { RefreshButton } from "@/components/dashboard/refresh-button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

type LoadErrorProps = {
  module: "Students" | "Payments" | "Portal" | "Dashboard" | "Announcements" | "Documents";
};

/** Takes the place of a page or list whose data could not be loaded. */
export function LoadError({ module }: LoadErrorProps) {
  const t = useTranslations(`${module}.error`);

  return (
    <Card role="alert">
      <EmptyState
        icon={CircleAlert}
        title={t("title")}
        description={t("description")}
        action={<RefreshButton />}
      />
    </Card>
  );
}
