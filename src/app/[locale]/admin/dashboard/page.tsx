import { Suspense } from "react";
import { AdminOverview } from "@/components/dashboard/admin-overview";
import { StatisticsSkeleton } from "@/components/dashboard/skeletons";
import { WelcomeBanner } from "@/components/dashboard/welcome-banner";
import { getPageMetadata } from "@/components/placeholder-page";
import { requireArea } from "@/lib/auth/session";

export const generateMetadata = () => getPageMetadata("admin.dashboard");

export default async function Page() {
  const { name } = await requireArea("admin");

  return (
    <div className="flex flex-col gap-4">
      <WelcomeBanner name={name} today={new Date()} />
      <Suspense fallback={<StatisticsSkeleton />}>
        <AdminOverview />
      </Suspense>
    </div>
  );
}
