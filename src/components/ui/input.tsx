import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const controlClasses =
  "w-full rounded-sm border border-border bg-surface px-3 text-base text-foreground placeholder:text-muted focus-visible:border-primary focus-visible:outline-1 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:bg-background disabled:opacity-70 aria-invalid:border-danger sm:text-sm";

export function Input({
  icon: Icon,
  className,
  ...props
}: ComponentProps<"input"> & { icon?: LucideIcon }) {
  const input = (
    <input
      className={cn(controlClasses, "h-11", Icon && "pl-10", className)}
      {...props}
    />
  );
  if (!Icon) return input;

  return (
    <div className="relative">
      <Icon
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
      />
      {input}
    </div>
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea className={cn(controlClasses, "min-h-28 py-2.5", className)} {...props} />
  );
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(controlClasses, "h-11", className)} {...props} />;
}
