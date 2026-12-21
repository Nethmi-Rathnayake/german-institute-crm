"use client";

import type { ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

const variants = {
  header: {
    // The marker sits on the bottom edge of the header.
    base: "relative flex h-full items-center px-3 text-[0.9375rem] font-semibold after:absolute after:inset-x-3 after:bottom-0 after:h-0.75 after:transition-colors",
    active: "text-primary after:bg-primary",
    inactive: "hover:text-primary hover:after:bg-border",
  },
  sidebar: {
    base: "relative flex items-center gap-3 rounded-sm px-3 py-2.5 short:py-2 text-sm font-medium text-white focus-visible:outline-white compact:justify-center",
    // The marker picks up the red of the logo.
    active: "bg-primary before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-l-sm before:bg-brand-red",
    inactive: "hover:bg-white/10",
  },
  sidebarChild: {
    base: "flex items-center gap-2.5 rounded-sm px-2.5 py-1.5 text-[0.8125rem] font-medium text-white focus-visible:outline-white compact:justify-center",
    active: "bg-white/20",
    inactive: "text-white/85 hover:bg-white/10 hover:text-white",
  },
};

export type NavVariant = keyof typeof variants;

export const navClasses = (variant: NavVariant, isActive: boolean) =>
  cn("transition-colors", variants[variant].base, variants[variant][isActive ? "active" : "inactive"]);

/** Whether the page is the address or one below it. */
export const isWithin = (pathname: string, href: string) =>
  pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

type NavLinkProps = {
  href: string;
  variant: NavVariant;
  icon?: ReactNode;
  children: ReactNode;
};

export function NavLink({ href, variant, icon, children }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = isWithin(pathname, href);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={navClasses(variant, isActive)}
    >
      {icon}
      {children}
    </Link>
  );
}
