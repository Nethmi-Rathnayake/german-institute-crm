import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Suspense } from "react";
import brandenburgGate from "@/assets/home/brandenburg-gate.jpg";
import { AuthStatus } from "@/components/auth/auth-status";
import { LoginForm } from "@/components/auth/login-form";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { Logo } from "@/components/layout/logo";
import { getPageMetadata } from "@/components/placeholder-page";
import { Link } from "@/i18n/navigation";
import { loginAsAdmin } from "@/lib/auth/actions";

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await getPageMetadata("auth.adminLogin")), robots: { index: false } };
}

// Lives in (auth), not in the admin folder, whose layout requires a login.
export default function AdminLoginPage() {
  const t = useTranslations("Auth.adminLogin");
  const tLayout = useTranslations("Layout");

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-navy lg:col-span-2">
      <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
        <Image src={brandenburgGate} alt="" fill preload sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-navy/85" />
      </div>

      {/* Wraps on the narrowest phones. */}
      <header className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-8 sm:py-6">
        <Logo inverted />
        <LocaleSwitcher inverted />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pt-4 pb-10 sm:px-6">
        <div className="motion-safe:animate-rise w-full max-w-md rounded-md border-t-4 border-primary bg-surface p-5 shadow-lg sm:p-8">
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-navy text-white">
              <ShieldCheck aria-hidden className="size-6" />
            </span>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t("heading")}
              </h1>
              <p className="text-pretty text-muted">{t("description")}</p>
            </div>
          </div>
          <div className="mt-7">
            <Suspense>
              <AuthStatus />
            </Suspense>
            <LoginForm action={loginAsAdmin} submitLabel={t("submit")} />
          </div>
          <p className="mt-6 flex items-center justify-center gap-2 border-t border-border pt-5 text-center text-sm text-muted">
            <Lock aria-hidden className="size-4 shrink-0" />
            {t("notice")}
          </p>
        </div>
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-2 py-2 text-sm font-medium text-white hover:underline focus-visible:outline-white"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {tLayout("backToWebsite")}
        </Link>
      </main>
    </div>
  );
}
