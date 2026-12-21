import { GraduationCap } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { useLevelName } from "@/components/progress/use-level-name";
import { Link } from "@/i18n/navigation";
import { PROGRESS_PATH } from "@/lib/students/filters";
import type { AdminOverview } from "@/lib/students/types";
import { ChartCard } from "./chart-card";

const RAMP = 6;

/** Light to dark in level order. More levels than steps share the nearest step. */
export const levelColor = (index: number, count: number) =>
  `var(--color-level-${count < 2 ? RAMP : Math.round((index * (RAMP - 1)) / (count - 1)) + 1})`;

type LevelsChartProps = {
  levels: AdminOverview["levels"];
  withoutLevel: number;
  /** Level ids by code, to open the progress list filtered by level. */
  levelIds?: Record<string, string>;
  className?: string;
};

/** Students by German level as columns, the value printed on each. */
export function LevelsChart({ levels, withoutLevel, levelIds = {}, className }: LevelsChartProps) {
  const t = useTranslations("Dashboard");
  const format = useFormatter();
  const levelName = useLevelName();
  const most = Math.max(1, ...levels.map((level) => level.students));
  const withLevel = levels.reduce((sum, level) => sum + level.students, 0);

  return (
    <ChartCard
      className={className}
      title={t("levels.title")}
      description={t("levels.description")}
      action={
        <span className="shrink-0 rounded-sm bg-primary-soft px-2 py-1 text-xs font-semibold text-primary tabular-nums">
          {t("levels.withLevel", { count: withLevel })}
        </span>
      }
    >
      <ul
        className="grid flex-1 items-end gap-2 border-b border-border sm:gap-4"
        style={{ gridTemplateColumns: `repeat(${Math.max(levels.length, 1)}, minmax(0, 1fr))` }}
      >
        {levels.map((level, index) => {
          const name = levelName(level);
          const label = `${level.code} – ${name}: ${t("levels.students", { count: level.students })}`;
          const id = levelIds[level.code];
          const bar = (
            <>
              {/* Shown while pointing at the column or focusing it. */}
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden w-max max-w-44 -translate-x-1/2 rounded-sm bg-navy px-2.5 py-1.5 text-center text-xs text-white shadow-lg group-hover:block group-focus-visible:block"
              >
                <span className="block font-semibold">{name}</span>
                {t("levels.students", { count: level.students })}
              </span>
              <span className="text-sm font-semibold tabular-nums">{format.number(level.students)}</span>
              <span
                aria-hidden
                className="mt-1 block w-full max-w-14 origin-bottom rounded-t-[4px] transition-[filter] group-hover:brightness-110 motion-safe:animate-grow"
                style={
                  {
                    height: level.students ? `${(level.students / most) * 100}%` : "3px",
                    minHeight: level.students ? "6px" : undefined,
                    backgroundColor: level.students
                      ? levelColor(index, levels.length)
                      : "var(--color-border)",
                    "--enter-delay": `${index * 70}ms`,
                  } as CSSProperties
                }
              />
            </>
          );
          const columnClasses =
            "group relative flex h-full flex-col items-center justify-end focus-visible:outline-offset-4";

          return (
            <li key={level.code} className="h-44 pt-6 short:h-36">
              <span className="sr-only">{label}</span>
              {id ? (
                <Link
                  href={`${PROGRESS_PATH}?level=${id}`}
                  aria-label={label}
                  className={columnClasses}
                >
                  {bar}
                </Link>
              ) : (
                <span aria-hidden className={columnClasses}>
                  {bar}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <ul
        aria-hidden
        className="mt-2 grid gap-2 text-center sm:gap-4"
        style={{ gridTemplateColumns: `repeat(${Math.max(levels.length, 1)}, minmax(0, 1fr))` }}
      >
        {levels.map((level) => (
          <li key={level.code} className="min-w-0">
            <span className="block text-sm font-bold">{level.code}</span>
            <span className="block text-[0.6875rem] leading-tight text-balance text-muted hyphens-auto max-sm:hidden">
              {levelName(level)}
            </span>
          </li>
        ))}
      </ul>
      {withoutLevel > 0 && (
        <p className="mt-4 flex items-center gap-2 text-xs text-muted">
          <GraduationCap aria-hidden className="size-4 shrink-0 text-primary" />
          {t("levels.withoutLevel", { count: withoutLevel })}
        </p>
      )}
    </ChartCard>
  );
}
