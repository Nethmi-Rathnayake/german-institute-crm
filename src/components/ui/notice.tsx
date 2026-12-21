import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const tones = {
  success: {
    icon: CircleCheck,
    classes: "border-success/30 bg-success-soft text-success",
  },
  error: { icon: CircleAlert, classes: "border-danger/30 bg-danger-soft text-danger" },
  info: { icon: Info, classes: "border-primary/30 bg-primary-soft text-foreground" },
};

export type NoticeTone = keyof typeof tones;

/** Colored message box. The parent decides whether to announce it. */
export function Notice({ tone, children }: { tone: NoticeTone; children: ReactNode }) {
  const { icon: Icon, classes } = tones[tone];

  return (
    <div className={cn("flex gap-3 rounded-sm border p-4 text-sm", classes)}>
      <Icon aria-hidden className="size-5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
