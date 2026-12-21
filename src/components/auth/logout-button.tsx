"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { getPathname, usePathname } from "@/i18n/navigation";
import { getArea, getLoginPath } from "@/lib/auth/access";
import { logout } from "@/lib/auth/actions";
import { cn } from "@/lib/cn";

const tones = {
  dark: "text-white hover:bg-white/10 focus-visible:outline-white",
  light: "hover:bg-primary-soft",
};

/** `tone` is the background it sits on. */
export function LogoutButton({ tone = "dark" }: { tone?: keyof typeof tones }) {
  const t = useTranslations("Auth.logout");
  const locale = useLocale();
  const loginPath = getLoginPath(getArea(usePathname()));
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const Icon = state === "busy" ? LoaderCircle : LogOut;

  async function handleClick() {
    setState("busy");
    try {
      await logout();
    } catch {
      setState("failed");
      return;
    }
    // A full page load also drops protected pages kept in the browser's memory.
    window.location.replace(getPathname({ href: loginPath, locale }));
  }

  return (
    <div>
      <button
        type="button"
        disabled={state === "busy"}
        onClick={handleClick}
        title={t("action")}
        className={cn(
          "flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium transition-colors disabled:opacity-60 compact:justify-center",
          tones[tone],
        )}
      >
        <Icon
          aria-hidden
          className={state === "busy" ? "size-5 shrink-0 animate-spin" : "size-5 shrink-0"}
        />
        <span className="compact:sr-only">{t("action")}</span>
      </button>
      <p role="status" className={cn("px-3 text-sm empty:hidden", tone === "dark" && "text-white")}>
        {state === "failed" && t("failed")}
      </p>
    </div>
  );
}
