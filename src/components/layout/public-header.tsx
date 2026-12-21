import { CircleQuestionMark, LifeBuoy, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/button";
import { publicNavigation } from "@/config/navigation";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { NavLink } from "./nav-link";
import { SidebarNav } from "./sidebar-nav";
import { SiteSearch } from "./site-search";

const utilityLinkClasses = 
  "inline-flex items-center gap-1.5 py-1 hover:underline focus-visible:outline-white";

export function PublicHeader() {
  const t = useTranslations("Navigation");
  const tLayout = useTranslations("Layout");
  const tBrand = useTranslations("Brand");

  return (
    // The negative offset equals the utility bar height, so that bar scrolls
    // away and only the main bar sticks.
    <header className="sticky top-0 z-40 shadow-sm md:-top-10">
      <div className="hidden h-10 bg-navy text-sm text-white md:block">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-end gap-6 whitespace-nowrap px-4 sm:px-6">
          <p className="mr-auto hidden text-white/80 lg:block">{tBrand("description")}</p>
          <Link href="/faq" className={utilityLinkClasses}>
            <CircleQuestionMark aria-hidden className="size-4" />
            {t("support.faq")}
          </Link>
          <Link href="/help" className={utilityLinkClasses}>
            <LifeBuoy aria-hidden className="size-4" />
            {t("support.help")}
          </Link>
          <div className="border-l border-white/25 pl-6">
            <LocaleSwitcher inverted fullNames />
          </div>
        </div>
      </div>

      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
          <Logo heightClassName="h-16" />

          <nav
            aria-label={tLayout("mainNavigation")}
            className="hidden h-full xl:block"
          >
            <ul className="flex h-full">
              {publicNavigation.map(({ href, labelKey }) => (
                <li key={href}>
                  <NavLink href={href} variant="header">
                    {t(labelKey)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="hidden items-center gap-3 xl:flex">
            <SiteSearch className="w-36" />
            <ButtonLink href="/login" variant="secondary">
              <User aria-hidden className="size-4" />
              {t("auth.login")}
            </ButtonLink>
            <ButtonLink href="/register" variant="accent">
              {t("auth.register")}
            </ButtonLink>
          </div>

          <MobileMenu className="xl:hidden">
            <SiteSearch />
            <SidebarNav items={publicNavigation} />
            <div className="flex flex-col gap-3">
              <ButtonLink href="/login" variant="secondary">
                {t("auth.login")}
              </ButtonLink>
              <ButtonLink href="/register" variant="secondary">
                {t("auth.register")}
              </ButtonLink>
            </div>
            <div className="mt-auto">
              <LocaleSwitcher inverted fullNames />
            </div>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
