import { Clock, CreditCard, TrendingUp, UserCheck, Users, UserX } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { LoadError } from "@/components/load-error";
import { getPayments } from "@/lib/payments/queries";
import type { PaymentListItem } from "@/lib/payments/types";
import { getAdminOverview, getLevels } from "@/lib/students/queries";
import type { AdminOverview as Overview } from "@/lib/students/types";
import { LevelsChart } from "./levels-chart";
import { PaymentsChart } from "./payments-chart";
import { PendingActivities } from "./pending-activities";
import { QuickActions } from "./quick-actions";
import { StatCard } from "./stat-card";

export async function AdminOverview() {
  const [overview, levels, pending] = await Promise.all([
    getAdminOverview(),
    getLevels(),
    getPayments({ search: "", status: "pending", page: 1 }),
  ]);
  if (!overview) return <LoadError module="Dashboard" />;

  return (
    <OverviewContent
      overview={overview}
      levelIds={Object.fromEntries((levels ?? []).map(({ code, id }) => [code, id]))}
      pendingPayments={pending?.items ?? null}
      now={new Date()}
    />
  );
}

const sections = [
  { key: "students", href: "/admin/students", icon: Users },
  { key: "payments", href: "/admin/payments", icon: CreditCard },
  { key: "progress", href: "/admin/progress", icon: TrendingUp },
] as const satisfies readonly { key: string; href: string; icon: LucideIcon }[];

type OverviewContentProps = {
  overview: Overview;
  levelIds?: Record<string, string>;
  /** The newest payments waiting for a decision, or null if they could not be loaded. */
  pendingPayments: PaymentListItem[] | null;
  now: Date;
};

/** Exported for rendering without the database. */
export function OverviewContent({ overview, levelIds, pendingPayments, now }: OverviewContentProps) {
  const t = useTranslations("Dashboard");
  const { students, payments, levels } = overview;
  const shareOfStudents = (count: number) => (students.total ? count / students.total : 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          href="/admin/students"
          icon={Users}
          tone="navy"
          label={t("stats.students")}
          value={students.total}
          note={t("stats.studentsNote")}
        />
        <StatCard
          href="/admin/students?status=active"
          icon={UserCheck}
          tone="success"
          share={shareOfStudents(students.active)}
          label={t("stats.active")}
          value={students.active}
          note={t("stats.activeNote")}
        />
        <StatCard
          href="/admin/students?status=inactive"
          icon={UserX}
          tone="danger"
          share={shareOfStudents(students.inactive)}
          label={t("stats.inactive")}
          value={students.inactive}
          note={t("stats.inactiveNote")}
        />
        <StatCard
          href="/admin/payments?status=pending"
          icon={Clock}
          tone="gold"
          label={t("stats.pending")}
          value={payments.pending}
          note={t("stats.pendingNote")}
          highlight={payments.pending > 0}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <LevelsChart className="lg:col-span-2" levels={levels} withoutLevel={students.withoutLevel} levelIds={levelIds} />
        <PaymentsChart payments={payments} getHref={(status) => `/admin/payments?status=${status}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <PendingActivities
          className="lg:col-span-2"
          pendingCount={payments.pending}
          payments={pendingPayments}
          withoutLevel={students.withoutLevel}
          now={now}
        />
        <QuickActions
          title={t("quick.title")}
          description={t("quick.description")}
          actions={sections.map(({ key, href, icon }) => ({
            href,
            icon,
            title: t(`sections.${key}.title`),
            text: t(`sections.${key}.link`),
          }))}
        />
      </div>
    </div>
  );
}
