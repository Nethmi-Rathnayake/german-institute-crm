import { ArrowRight, CircleCheck, CircleX, Clock, GraduationCap, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { ChartCard } from "@/components/dashboard/chart-card";
import { usePaymentFormats } from "@/components/payments/use-payment-formats";
import { Notice } from "@/components/ui/notice";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { MyPayment } from "@/lib/payments/types";

/** How many waiting payments the card lists. */
const PENDING_SHOWN = 3;

const tiles = {
  danger: "bg-brand-red text-white",
  gold: "bg-chart-pending text-white",
  navy: "bg-primary text-white",
};

type Step = {
  key: string;
  icon: LucideIcon;
  tone: keyof typeof tiles;
  title: string;
  text: string;
  href?: string;
  /** The link's label. Without it the whole row is a quiet link or no link at all. */
  action?: string;
  /** Shown instead of an action, such as "In review". */
  status?: string;
};

type NextStepsProps = {
  /** Null if they could not be loaded. */
  payments: MyPayment[] | null;
  /** Personal details the student has not filled in. */
  missingDetails: number;
  hasLevel: boolean;
  now: Date;
  className?: string;
};

/** What the student can do next: correct a rejected slip, wait for a check, fill in details. */
export function NextSteps({ payments, missingDetails, hasLevel, now, className }: NextStepsProps) {
  const t = useTranslations("Portal.dashboard.next");
  const format = useFormatter();
  const formats = usePaymentFormats();

  const rejected = (payments ?? []).filter(({ status, replacedBy }) => status === "rejected" && !replacedBy);
  const pending = (payments ?? []).filter(({ status }) => status === "pending");
  const steps: Step[] = [
    ...rejected.map((payment) => ({
      key: payment.id,
      icon: CircleX,
      tone: "danger" as const,
      title: t("rejected", { amount: formats.amount(payment.amount, payment.currency) }),
      text: payment.rejectionReason ? t("reason", { reason: payment.rejectionReason }) : "",
      href: `/student/payments/new?replaces=${payment.id}`,
      action: t("correct"),
    })),
    ...pending.slice(0, PENDING_SHOWN).map((payment) => ({
      key: payment.id,
      icon: Clock,
      tone: "gold" as const,
      title: t("pending", { amount: formats.amount(payment.amount, payment.currency) }),
      text: t("sent", { time: format.relativeTime(new Date(payment.submittedAt), now) }),
      href: "/student/payments",
      status: t("inReview"),
    })),
    ...(missingDetails > 0
      ? [
          {
            key: "profile",
            icon: UserRound,
            tone: "navy" as const,
            title: t("profile"),
            text: t("profileMissing", { count: missingDetails }),
            href: "/student/profile/edit",
            action: t("profileAction"),
          },
        ]
      : []),
    ...(hasLevel
      ? []
      : [
          {
            key: "level",
            icon: GraduationCap,
            tone: "navy" as const,
            title: t("noLevel"),
            text: t("noLevelText"),
          },
        ]),
  ];
  // Waiting payments beyond those listed still count.
  const open = steps.length + Math.max(pending.length - PENDING_SHOWN, 0);

  return (
    <ChartCard
      className={className}
      title={t("title")}
      description={t("description")}
      action={
        <span
          className={cn(
            "shrink-0 rounded-sm px-2 py-1 text-xs font-semibold tabular-nums",
            open > 0 ? "bg-warning-soft text-warning" : "bg-success-soft text-success",
          )}
        >
          {open > 0 ? t("count", { count: open }) : t("none")}
        </span>
      }
    >
      {payments === null && (
        <div className="mb-3">
          <Notice tone="error">{t("error")}</Notice>
        </div>
      )}
      {steps.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
          <span className="grid size-12 place-items-center bg-success-soft text-success [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]">
            <CircleCheck aria-hidden className="size-6" />
          </span>
          <p className="font-semibold">{t("emptyTitle")}</p>
          <p className="text-sm text-muted">{t("emptyText")}</p>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-sm border border-border">
          {steps.map(({ key, icon: Icon, tone, title, text, href, action, status }) => {
            const content = (
              <>
                <span
                  aria-hidden
                  className={cn(
                    "grid size-9 shrink-0 place-items-center [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)]",
                    tiles[tone],
                  )}
                >
                  <Icon className="size-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{title}</span>
                  {text && <span className="block text-xs text-muted wrap-anywhere">{text}</span>}
                </span>
                {status && (
                  <span className="shrink-0 rounded-sm bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning">
                    {status}
                  </span>
                )}
                {action && (
                  <span className="hidden shrink-0 items-center gap-1 text-xs font-semibold text-primary sm:flex">
                    {action}
                    <ArrowRight
                      aria-hidden
                      className="size-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                    />
                  </span>
                )}
              </>
            );
            const rowClasses = "flex items-center gap-3 px-3 py-2.5";
            return (
              <li key={key}>
                {href ? (
                  <Link href={href} className={cn("group transition-colors hover:bg-background", rowClasses)}>
                    {content}
                  </Link>
                ) : (
                  <div className={rowClasses}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {pending.length > PENDING_SHOWN && (
        <Link
          href="/student/payments"
          className="mt-2 inline-flex items-center gap-1 self-start text-sm font-semibold text-primary hover:underline"
        >
          {t("showAll", { count: pending.length })}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </ChartCard>
  );
}
