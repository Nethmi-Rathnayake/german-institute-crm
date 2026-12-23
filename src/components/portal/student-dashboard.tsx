import { Clock, CreditCard, GraduationCap, TrendingUp, Upload, UserRound } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { RecentAnnouncements } from "@/components/announcements/recent-announcements";
import { PaymentsChart } from "@/components/dashboard/payments-chart";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { StatCard } from "@/components/dashboard/stat-card";
import { WelcomeBanner } from "@/components/dashboard/welcome-banner";
import { PaymentSteps } from "@/components/payments/payment-steps";
import { useLevelName } from "@/components/progress/use-level-name";
import type { MyAnnouncement } from "@/lib/announcements/types";
import { PAYMENT_STATUSES, type PaymentStatus } from "@/lib/domain";
import { capitalizeName } from "@/lib/names";
import type { MyPayment } from "@/lib/payments/types";
import type { Level, MyProfile } from "@/lib/students/types";
import { LevelJourney } from "./level-journey";
import { NextSteps } from "./next-steps";
import { getProfileCompletion } from "./profile-completion";

type StudentDashboardProps = {
  profile: MyProfile;
  /** Null if they could not be loaded. */
  payments: MyPayment[] | null;
  /** All active levels in order, or null if they could not be loaded. */
  levels: Level[] | null;
  /** The newest published announcements, or null if they could not be loaded. */
  announcements: MyAnnouncement[] | null;
  today: Date;
};

/**
 * The student's overview: figures, announcements, what to do next, payments, level and
 * shortcuts.
 */
export function StudentDashboard({ profile, payments, levels, announcements, today }: StudentDashboardProps) {
  const t = useTranslations("Portal.dashboard");
  const tNavigation = useTranslations("Navigation.student");
  const format = useFormatter();
  const levelName = useLevelName();
  const completion = getProfileCompletion(profile);
  const counts = Object.fromEntries(
    PAYMENT_STATUSES.map((status) => [
      status,
      (payments ?? []).filter((payment) => payment.status === status).length,
    ]),
  ) as Record<PaymentStatus, number>;

  return (
    <div className="flex flex-col gap-4">
      <WelcomeBanner name={capitalizeName(profile.fullName)} today={today}>
        <span className="tabular-nums">{t("studentNumber", { number: profile.studentNumber })}</span>
      </WelcomeBanner>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          href="/student/progress"
          icon={GraduationCap}
          tone="navy"
          label={t("stats.level")}
          value={profile.level?.code ?? "–"}
          note={profile.level ? levelName(profile.level) : t("stats.levelNone")}
        />
        <StatCard
          href="/student/progress"
          icon={TrendingUp}
          tone="success"
          label={t("stats.progress")}
          value={profile.level ? format.number(profile.progress / 100, { style: "percent" }) : "–"}
          share={profile.level ? profile.progress / 100 : undefined}
          note={profile.level ? t("stats.progressNote") : t("stats.progressNoLevel")}
        />
        <StatCard
          href="/student/payments"
          icon={Clock}
          tone="gold"
          label={t("stats.pending")}
          value={payments ? counts.pending : "–"}
          note={t("stats.pendingNote")}
          highlight={counts.pending > 0}
        />
        <StatCard
          href="/student/profile"
          icon={UserRound}
          tone="navy"
          label={t("stats.profile")}
          value={`${completion.done}/${completion.total}`}
          share={completion.done / completion.total}
          note={t("stats.profileNote")}
        />
      </div>

      <RecentAnnouncements announcements={announcements} />

      <div className="grid gap-4 lg:grid-cols-3">
        <NextSteps
          className="lg:col-span-2"
          payments={payments}
          missingDetails={completion.missing.length}
          hasLevel={profile.level !== null}
          now={today}
        />
        <PaymentsChart
          payments={counts}
          title={t("payments.title")}
          description={t("payments.description")}
          empty={t("payments.empty")}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <LevelJourney className="lg:col-span-2" profile={profile} levels={levels} />
        <QuickActions
          title={t("quick.title")}
          description={t("quick.description")}
          actions={[
            { href: "/student/payments/new", icon: Upload, title: tNavigation("paymentsUpload"), text: t("quick.upload") },
            { href: "/student/payments", icon: CreditCard, title: tNavigation("payments"), text: t("quick.payments") },
            { href: "/student/progress", icon: TrendingUp, title: tNavigation("progress"), text: t("quick.progress") },
            { href: "/student/profile", icon: UserRound, title: tNavigation("profile"), text: t("quick.profile") },
          ]}
        />
      </div>

      <PaymentSteps />
    </div>
  );
}
