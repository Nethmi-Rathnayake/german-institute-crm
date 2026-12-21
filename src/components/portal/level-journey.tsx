import { MessageSquareQuote } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { ChartCard } from "@/components/dashboard/chart-card";
import { levelColor } from "@/components/dashboard/levels-chart";
import { usePaymentFormats } from "@/components/payments/use-payment-formats";
import { ProgressBar } from "@/components/progress/progress-bar";
import { useLevelName } from "@/components/progress/use-level-name";
import { cn } from "@/lib/cn";
import type { Level, MyProfile } from "@/lib/students/types";

type LevelJourneyProps = {
  profile: Pick<MyProfile, "level" | "progress" | "progressNote" | "progressUpdatedAt">;
  /** All active levels in order, or null if they could not be loaded. */
  levels: Level[] | null;
  className?: string;
};

/** The student's level among all levels, filled up to their progress within it. */
export function LevelJourney({ profile, levels, className }: LevelJourneyProps) {
  const t = useTranslations("Portal.dashboard.level");
  const tProgress = useTranslations("Progress");
  const format = useFormatter();
  const formats = usePaymentFormats();
  const levelName = useLevelName();
  const { level, progress } = profile;
  const percent = Math.min(Math.max(progress, 0), 100);
  const current = level ? (levels ?? []).findIndex(({ id }) => id === level.id) : -1;

  return (
    <ChartCard
      className={className}
      title={t("title")}
      description={t("description")}
      action={
        level && (
          <span className="shrink-0 rounded-sm bg-primary-soft px-2 py-1 text-xs font-semibold text-primary">
            {level.code}
          </span>
        )
      }
    >
      {level ? (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-4xl leading-none font-bold tracking-tight tabular-nums">
            {format.number(percent / 100, { style: "percent" })}
          </span>
          <span className="text-sm text-muted">
            {t("inLevel", { level: `${level.code} – ${levelName(level)}` })}
          </span>
        </p>
      ) : (
        <p className="text-sm text-muted">{t("none")}</p>
      )}

      {levels && levels.length > 0 && (current >= 0 || !level) ? (
        <ol
          className="mt-6 grid gap-1.5 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${levels.length}, minmax(0, 1fr))` }}
        >
          {levels.map((item, index) => {
            const isCurrent = index === current;
            const color = levelColor(index, levels.length);
            return (
              <li key={item.id} aria-current={isCurrent ? "step" : undefined} className="min-w-0">
                {/* Marks the student's own level above its step. */}
                <span
                  aria-hidden
                  className={cn(
                    "mb-1.5 flex h-5 justify-center text-[0.6875rem] font-semibold whitespace-nowrap text-primary",
                    !isCurrent && "invisible",
                  )}
                >
                  {t("here")}
                </span>
                <span
                  className={cn(
                    "relative block h-3 overflow-hidden rounded-sm",
                    index > current || isCurrent ? "bg-background" : "",
                    isCurrent && "ring-2 ring-primary/25 ring-offset-1",
                  )}
                  style={index < current ? { backgroundColor: color } : undefined}
                  {...(isCurrent && {
                    role: "progressbar",
                    "aria-label": tProgress("progressInLevel", { level: item.code }),
                    "aria-valuemin": 0,
                    "aria-valuemax": 100,
                    "aria-valuenow": percent,
                  })}
                >
                  {isCurrent && (
                    <span
                      className="absolute inset-y-0 left-0 origin-left motion-safe:animate-grow-x"
                      style={{ width: `${percent}%`, backgroundColor: color } as CSSProperties}
                    />
                  )}
                </span>
                <span
                  className={cn(
                    "mt-2 block text-center text-sm font-bold",
                    isCurrent ? "text-primary" : index > current && "text-muted",
                  )}
                >
                  {item.code}
                </span>
                <span className="block text-center text-[0.6875rem] leading-tight text-balance text-muted hyphens-auto max-sm:hidden">
                  {levelName(item)}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        level && (
          <div className="mt-4">
            <ProgressBar
              value={percent}
              label={tProgress("progressInLevel", { level: level.code })}
              size="lg"
            />
          </div>
        )
      )}

      {level && profile.progressNote && (
        <figure className="mt-5 flex gap-3 rounded-sm border border-primary/20 bg-primary-soft/50 p-3">
          <MessageSquareQuote aria-hidden className="mt-0.5 size-4.5 shrink-0 text-primary" />
          <div className="min-w-0 text-sm">
            <figcaption className="text-xs font-semibold text-muted">{t("note")}</figcaption>
            <blockquote className="mt-0.5 wrap-anywhere">{profile.progressNote}</blockquote>
          </div>
        </figure>
      )}
      {level && profile.progressUpdatedAt && (
        <p className="mt-auto pt-4 text-xs text-muted">
          {t("updated", { date: formats.date(profile.progressUpdatedAt) })}
        </p>
      )}
    </ChartCard>
  );
}
