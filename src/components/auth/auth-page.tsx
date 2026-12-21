import { ArrowLeft, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import type { ReactNode } from "react";
import brandenburgGate from "@/assets/home/brandenburg-gate.jpg";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { Logo } from "@/components/layout/logo";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type AuthPageProps = {
  panelTitle: string;
  panelDescription: string;
  features?: { icon: LucideIcon; label: string }[];
  icon: LucideIcon;
  heading: string;
  description: string;
  /** Wider card, for forms with two columns. */
  wide?: boolean;
  /** Link to the related page, below the form. */
  footer: ReactNode;
  /** The form. */
  children: ReactNode;
};

/**
 * Angled photo panel beside a form card. On small screens the panel is a compact
 * header that the card overlaps.
 */
export function AuthPage({
  panelTitle,
  panelDescription,
  features = [],
  icon: Icon,
  heading,
  description,
  wide = false,
  footer,
  children,
}: AuthPageProps) {
  const t = useTranslations("Layout");

  return (
    <>
      <div>
        <div className="relative isolate flex flex-col gap-8 px-4 pt-6 pb-16 text-white sm:px-6 lg:sticky lg:top-0 lg:min-h-dvh lg:gap-14 lg:p-12 lg:pr-24">
          <div className="absolute inset-0 -z-10 bg-primary lg:[clip-path:polygon(0_0,100%_0,90%_100%,0_100%)]" />
          <div className="absolute inset-0 -z-10 overflow-hidden bg-navy lg:[clip-path:polygon(0_0,96%_0,86%_100%,0_100%)]">
            {/* On large screens the photo fills only the lower part, so the
                heading stands on plain navy. */}
            <div className="absolute inset-0 overflow-hidden lg:top-[35%]">
              <Image
                src={brandenburgGate}
                alt=""
                fill
                preload
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="motion-safe:animate-settle object-cover"
              />
            </div>
            {/* Starts a little above the photo, to cover its upper edge. */}
            <div className="absolute inset-0 bg-navy/80 lg:top-[calc(35%-2px)] lg:bg-transparent lg:bg-linear-to-b lg:from-navy lg:via-navy/45 lg:to-navy/20" />
          </div>
          {/* Wraps on the narrowest phones. */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Logo inverted />
            <LocaleSwitcher inverted />
          </div>
          <div className="max-w-2xl">
            <h2 className="motion-safe:animate-rise text-2xl font-bold tracking-tight text-balance sm:text-3xl lg:text-4xl lg:leading-tight">
              {panelTitle}
            </h2>
            <p className="motion-safe:animate-rise mt-2 text-white/90 [--enter-delay:100ms] lg:mt-4 lg:text-lg">
              {panelDescription}
            </p>
            {features.length > 0 && (
              <ul className="motion-safe:animate-rise mt-6 hidden gap-3 [--enter-delay:200ms] md:grid md:grid-cols-2 lg:mt-8 lg:grid-cols-1 xl:grid-cols-2">
                {features.map(({ icon: FeatureIcon, label }) => (
                  <li
                    key={label}
                    className="flex items-center gap-3 rounded-sm border border-white/20 bg-navy/80 p-3 text-sm font-semibold"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary">
                      <FeatureIcon aria-hidden className="size-5" />
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <main className="relative -mt-10 flex min-w-0 flex-1 flex-col items-center px-4 pb-10 sm:px-6 lg:mt-0 lg:justify-center lg:py-10">
        <div
          className={cn(
            "motion-safe:animate-rise w-full rounded-md border border-t-4 border-border border-t-primary bg-surface p-5 shadow-lg sm:p-8",
            wide ? "max-w-xl" : "max-w-md",
          )}
        >
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary">
              <Icon aria-hidden className="size-6" />
            </span>
            <h1 className="min-w-0 text-2xl font-bold tracking-tight sm:text-3xl">
              {heading}
            </h1>
          </div>
          <p className="mt-4 text-pretty text-muted">{description}</p>
          <div className="mt-6">{children}</div>
          <div className="mt-6 border-t border-border pt-6 text-center text-sm">
            {footer}
          </div>
        </div>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 py-2 text-sm font-medium text-muted transition-colors hover:text-primary"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {t("backToWebsite")}
        </Link>
      </main>
    </>
  );
}
