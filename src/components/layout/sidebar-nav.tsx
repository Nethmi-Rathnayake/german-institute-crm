import { useTranslations } from "next-intl";
import type { NavigationItem } from "@/config/navigation";
import { NavAccordion, NavGroup } from "./nav-group";
import { NavLink } from "./nav-link";

export function SidebarNav({ items }: { items: NavigationItem[] }) {
  const t = useTranslations("Navigation");
  const tLayout = useTranslations("Layout");

  return (
    <nav aria-label={tLayout("mainNavigation")}>
      <NavAccordion>
        <ul className="flex flex-col gap-1">
          {items.map(({ href, labelKey, icon: Icon, children }) => (
            <li key={href} title={t(labelKey)}>
              {children ? (
                // Icons are rendered here: components cannot be passed to the client.
                <NavGroup
                  id={href}
                  label={t(labelKey)}
                  icon={<Icon aria-hidden className="size-5 shrink-0" />}
                  items={children.map(({ href: childHref, labelKey: childKey, icon: ChildIcon }) => ({
                    href: childHref,
                    label: t(childKey),
                    icon: <ChildIcon aria-hidden className="size-4 shrink-0" />,
                  }))}
                />
              ) : (
                <NavLink
                  href={href}
                  variant="sidebar"
                  icon={<Icon aria-hidden className="size-5 shrink-0" />}
                >
                  <span className="whitespace-nowrap compact:sr-only">{t(labelKey)}</span>
                </NavLink>
              )}
            </li>
          ))}
        </ul>
      </NavAccordion>
    </nav>
  );
}
