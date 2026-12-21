import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { Level } from "@/lib/students/types";
import { useLevelName } from "./use-level-name";

/** "A2 · Elementary", or a warning that no level is set. */
export function LevelBadge({ level, withName = true }: { level: Level | null; withName?: boolean }) {
  const t = useTranslations("Progress");
  const levelName = useLevelName();
  if (!level) return <Badge tone="warning">{t("noLevel")}</Badge>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge tone="info">{level.code}</Badge>
      {withName && <span>{levelName(level)}</span>}
    </span>
  );
}
