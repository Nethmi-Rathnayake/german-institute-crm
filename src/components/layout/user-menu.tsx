import { ChevronDown, Globe, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { LogoutButton } from "@/components/auth/logout-button";
import { Dropdown } from "@/components/ui/dropdown";
import type { PageLink } from "@/config/navigation";
import { Link } from "@/i18n/navigation";
import type { CurrentUser } from "@/lib/auth/session";
import { USER_ROLES } from "@/lib/domain";
import { getInitials } from "@/lib/initials";

const itemClasses =
  "flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium transition-colors hover:bg-primary-soft";

/** The account link is the profile page of the student area. Admins have none. */
export function UserMenu({ user, pages }: { user: CurrentUser; pages: PageLink[] }) {
  const t = useTranslations("Layout");
  const tNavigation = useTranslations("Navigation");
  const tRoles = useTranslations("Roles");
  // USER_ROLES starts with the most powerful role.
  const role = USER_ROLES.find((candidate) => user.roles.includes(candidate));
  const accountPage = pages.find(({ labelKey }) => labelKey === "student.profile");

  return (
    <Dropdown
      label={t("userMenu", { name: user.name })}
      triggerClassName="gap-3 lg:px-2"
      trigger={
        <>
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-navy text-sm font-semibold text-white"
          >
            {getInitials(user.name)}
          </span>
          <span className="hidden max-w-40 text-left leading-tight lg:block">
            <span className="block truncate text-sm font-semibold">{user.name}</span>
            {role && <span className="block text-xs text-muted">{tRoles(role)}</span>}
          </span>
          <ChevronDown aria-hidden className="hidden size-4 shrink-0 text-muted lg:block" />
        </>
      }
    >
      <div className="border-b border-border px-5 py-4">
        <p className="font-semibold break-words">{user.name}</p>
        {role && <p className="text-sm text-muted">{tRoles(role)}</p>}
      </div>
      <div className="p-2">
        {accountPage && (
          <Link href={accountPage.href} className={itemClasses}>
            <User aria-hidden className="size-5 shrink-0" />
            {tNavigation(accountPage.labelKey)}
          </Link>
        )}
        <Link href="/" className={itemClasses}>
          <Globe aria-hidden className="size-5 shrink-0" />
          {t("backToWebsite")}
        </Link>
        <LogoutButton tone="light" />
      </div>
    </Dropdown>
  );
}
