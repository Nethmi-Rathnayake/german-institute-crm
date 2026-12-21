import { useFormatter, useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

type ProgressBarProps = {
  /** 0 to 100, as set by an admin. */
  value: number;
  /** Accessible name, e.g. the level it belongs to. */
  label: string;
  size?: "sm" | "lg";
};

export function ProgressBar({ value, label, size = "sm" }: ProgressBarProps) {
  const t = useTranslations("Progress");
  const format = useFormatter();
  const percent = Math.min(Math.max(value, 0), 100);
  const text = format.number(percent / 100, { style: "percent" });

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={t("percentOfLevel", { percent: text })}
        className={cn(
          "min-w-16 flex-1 overflow-hidden rounded-sm bg-primary-soft",
          size === "lg" ? "h-3" : "h-2",
        )}
      >
        <div
          className={cn("h-full rounded-sm", percent === 100 ? "bg-success" : "bg-primary")}
          style={{ width: `${percent}%` }}
        />
      </div>
      <span
        aria-hidden
        className={cn("shrink-0 font-semibold tabular-nums", size === "lg" ? "text-lg" : "text-sm")}
      >
        {text}
      </span>
    </div>
  );
}
