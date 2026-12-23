import { RECENT_ANNOUNCEMENTS } from "@/components/announcements/recent-announcements";
import { LoadError } from "@/components/load-error";
import { getPageMetadata } from "@/components/placeholder-page";
import { StudentDashboard } from "@/components/portal/student-dashboard";
import { getMyAnnouncements } from "@/lib/announcements/queries";
import { requireArea } from "@/lib/auth/session";
import { getMyPayments } from "@/lib/payments/queries";
import { getMyProfile } from "@/lib/portal/queries";
import { getLevels } from "@/lib/students/queries";

export const generateMetadata = () => getPageMetadata("student.dashboard");

export default async function Page() {
  await requireArea("student");
  const [profile, payments, levels, announcements] = await Promise.all([
    getMyProfile(),
    getMyPayments(),
    getLevels(),
    getMyAnnouncements(RECENT_ANNOUNCEMENTS),
  ]);
  if (!profile) return <LoadError module="Portal" />;
  return (
    <StudentDashboard
      profile={profile}
      payments={payments}
      levels={levels}
      announcements={announcements}
      today={new Date()}
    />
  );
}
