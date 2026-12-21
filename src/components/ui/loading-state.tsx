import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 px-6 py-12 text-sm text-muted"
    >
      <LoaderCircle aria-hidden className="size-5 animate-spin text-primary" />
      {label}
    </div>
  );
}

/** Placeholder block; set its dimensions with `className`. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("animate-pulse rounded-sm bg-border", className)} />
  );
}
