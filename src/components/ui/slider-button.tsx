import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type SliderButtonProps = Omit<ComponentProps<"button">, "children"> & {
  icon: LucideIcon;
  label: string;
};

/** Square icon button for slider controls. */
export function SliderButton({
  icon: Icon,
  label,
  className,
  ...props
}: SliderButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "flex size-11 items-center justify-center rounded-sm border border-primary bg-surface text-primary transition duration-300 ease-smooth hover:bg-primary hover:text-white hover:shadow-lg motion-safe:hover:-translate-y-1",
        className,
      )}
      {...props}
    >
      <Icon aria-hidden className="size-5" />
    </button>
  );
}
