"use client";

import { RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** `text` is a plain link style for navy backgrounds. */
export function RefreshButton({ variant = "button" }: { variant?: "button" | "text" }) {
  const t = useTranslations("Dashboard");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const refresh = () => startTransition(() => router.refresh());

  if (variant === "button") {
    return (
      <Button variant="secondary" size="sm" loading={isPending} onClick={refresh}>
        {!isPending && <RefreshCw aria-hidden className="size-4" />}
        {t("refresh")}
      </Button>
    );
  }
  return (
    <button
      type="button"
      disabled={isPending}
      aria-busy={isPending || undefined}
      onClick={refresh}
      className="inline-flex items-center gap-1.5 py-1 font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-white"
    >
      <RefreshCw aria-hidden className={cn("size-3.5", isPending && "animate-spin")} />
      {t("refresh")}
    </button>
  );
}
