import { Circle, CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { passwordRules } from "@/lib/validation/auth";
import { cn } from "@/lib/cn";

const rules = ["length", "letter", "number"] as const;

/** Shows which password requirements the current input meets. */
export function PasswordChecklist({ password }: { password: string }) {
  const t = useTranslations("Auth.passwordRules");

  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {rules.map((rule) => {
        const isMet = passwordRules[rule](password);
        const Icon = isMet ? CircleCheck : Circle;
        return (
          <li
            key={rule}
            className={cn(
              "flex items-center gap-1.5 transition-colors",
              isMet ? "text-success" : "text-muted",
            )}
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            {t(rule)}
            {isMet && <span className="sr-only">{t("met")}</span>}
          </li>
        );
      })}
    </ul>
  );
}
