import { useTranslations } from "next-intl";
import { ProgressCard } from "@/components/progress/progress-card";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { Level, MyProfile } from "@/lib/students/types";
import { useLevelName } from "@/components/progress/use-level-name";

/** Level and progress as the admins set them, and where the level sits among all. */
export function MyProgress({ profile, levels }: { profile: MyProfile; levels: Level[] | null }) {
  const t = useTranslations("Portal.progress");
  const levelName = useLevelName();

  return (
    <div className="flex flex-col gap-4">
      <ProgressCard student={profile} />
      {levels && levels.length > 0 && (
        <Card>
          <CardHeader title={t("levelsTitle")} />
          <CardContent>
            <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {levels.map((level) => {
                const isCurrent = level.id === profile.level?.id;
                return (
                  <li
                    key={level.id}
                    aria-current={isCurrent ? "step" : undefined}
                    className={cn(
                      "rounded-sm border p-3 text-sm",
                      isCurrent ? "border-primary bg-primary-soft" : "border-border",
                    )}
                  >
                    <p className="flex items-center justify-between gap-2 font-semibold">
                      <span>
                        {level.code} · {levelName(level)}
                      </span>
                      {isCurrent && <span className="text-xs text-primary">{t("yourLevel")}</span>}
                    </p>
                    {level.description && (
                      <p className="mt-1 text-xs text-muted">{level.description}</p>
                    )}
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>
      )}
      <p className="text-sm text-muted">{t("readOnly")}</p>
    </div>
  );
}
