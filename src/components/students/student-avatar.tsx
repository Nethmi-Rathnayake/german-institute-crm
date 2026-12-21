import { cn } from "@/lib/cn";
import { getInitials } from "@/lib/initials";

export function StudentAvatar({ name, large = false }: { name: string; large?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-sm font-semibold",
        large
          ? "size-16 bg-white text-xl text-navy"
          : "size-9 bg-primary-soft text-sm text-primary",
      )}
    >
      {getInitials(name)}
    </span>
  );
}
