import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

const steps = ["transfer", "upload", "check"] as const;

/** How paying works, in three steps. Side by side, or stacked beside a form. */
export function PaymentSteps({ stacked = false }: { stacked?: boolean }) {
  const t = useTranslations("Payments.steps");

  return (
    <Card className="p-5">
      <h2 className="font-semibold">{t("title")}</h2>
      <ol className={cn("mt-4 grid gap-4", !stacked && "md:grid-cols-3")}>
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3">
            <span
              aria-hidden
              className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-sm font-bold text-primary"
            >
              {index + 1}
            </span>
            <div className="min-w-0 text-sm">
              <p className="font-semibold">{t(`${step}.title`)}</p>
              <p className="mt-0.5 text-muted">{t(`${step}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
