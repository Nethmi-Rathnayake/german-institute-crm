import { useTranslations } from "next-intl";
import { cookies } from "next/headers";
import { Suspense, type ComponentProps } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { SIDEBAR_COOKIE } from "@/components/layout/sidebar-cookie";
import { LoadingState } from "@/components/ui/loading-state";
import type { Area } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";

type ProtectedAreaProps = { area: Area } & Omit<
  ComponentProps<typeof DashboardShell>,
  "user" | "sidebarCollapsed"
>;

/** Dashboard frame that appears only once the user's role has been checked. */
export function ProtectedArea(props: ProtectedAreaProps) {
  return (
    <Suspense fallback={<AreaLoading />}>
      <CheckedArea {...props} />
    </Suspense>
  );
}

async function CheckedArea({ area, ...props }: ProtectedAreaProps) {
  const user = await requireArea(area);
  const sidebar = (await cookies()).get(SIDEBAR_COOKIE);
  return (
    <DashboardShell user={user} sidebarCollapsed={sidebar?.value === "1"} {...props} />
  );
}

export function AreaLoading() {
  const t = useTranslations("Layout");
  return <LoadingState label={t("loading")} />;
}
