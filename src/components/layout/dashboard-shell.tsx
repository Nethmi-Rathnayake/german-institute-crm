import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LogoutButton } from "@/components/auth/logout-button";
import { ToastProvider } from "@/components/ui/toast";
import type { NavigationItem } from "@/config/navigation";
import type { CurrentUser } from "@/lib/auth/session";
import { Breadcrumb } from "./breadcrumb";
import { LocaleSwitcher } from "./locale-switcher";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { Sidebar } from "./sidebar";
import { SidebarNav } from "./sidebar-nav";
import { SiteSearch } from "./site-search";
import { UserMenu } from "./user-menu";

type DashboardShellProps = {
  title: string;
  navigation: NavigationItem[];
  user: CurrentUser;
  sidebarCollapsed: boolean;
  children: ReactNode;
};

function SidebarFooter() {
  return (
    <>
      <LogoutButton />
      {/* Stacks the languages while the sidebar shows icons only. */}
      <div className="mt-2 px-3 compact:px-0 compact:[&>div]:flex-col">
        <LocaleSwitcher inverted />
      </div>
    </>
  );
}

/** Sidebar and top bar shared by all protected areas. */
export function DashboardShell({
  title,
  navigation,
  user,
  sidebarCollapsed,
  children,
}: DashboardShellProps) {
  const t = useTranslations("Layout");
  // Without the icons, which cannot be passed to Client Components.
  const toPage = ({ href, labelKey }: NavigationItem) => ({ href, labelKey });
  const pages = navigation.map(toPage);
  const searchable = navigation.flatMap((item) => [
    toPage(item),
    // Views of a page ("?status=…") are not pages of their own.
    ...(item.children?.filter(({ href }) => href !== item.href && !href.includes("?")).map(toPage) ?? []),
  ]);

  return (
    <div className="flex min-h-dvh">
      <Sidebar
        initiallyCollapsed={sidebarCollapsed}
        logo={<Logo heightClassName="h-bar-logo" />}
        footer={<SidebarFooter />}
      >
        <SidebarNav items={navigation} />
      </Sidebar>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-bar items-center gap-2 border-b border-border bg-surface px-4 sm:px-6">
          <MobileMenu className="md:hidden" logo={<Logo />}>
            <SiteSearch pages={searchable} />
            <SidebarNav items={navigation} />
            <div className="mt-auto border-t border-white/20 pt-4">
              <SidebarFooter />
            </div>
          </MobileMenu>
          <Breadcrumb area={title} pages={pages} />
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <SiteSearch pages={searchable} className="hidden w-52 md:block lg:w-40 xl:w-72" />
            <UserMenu user={user} pages={pages} />
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6">
          <ToastProvider closeLabel={t("closeMessage")}>{children}</ToastProvider>
        </main>
      </div>
    </div>
  );
}
