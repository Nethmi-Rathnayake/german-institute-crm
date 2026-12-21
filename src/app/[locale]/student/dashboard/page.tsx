import { LoadError } from "@/components/load-error";
import { getPageMetadata } from "@/components/placeholder-page";
import { StudentDashboard } from "@/components/portal/student-dashboard";
import { requireArea } from "@/lib/auth/session";
import { getMyPayments } from "@/lib/payments/queries";
import { getMyProfile } from "@/lib/portal/queries";
import { getLevels } from "@/lib/students/queries";

export const generateMetadata = () => getPageMetadata("student.dashboard");

export default async function Page() {
  await requireArea("student");
  const [profile, payments, levels] = await Promise.all([getMyProfile(), getMyPayments(), getLevels()]);
  if (!profile) return <LoadError module="Portal" />;
  return <StudentDashboard profile={profile} payments={payments} levels={levels} today={new Date()} />;
}
