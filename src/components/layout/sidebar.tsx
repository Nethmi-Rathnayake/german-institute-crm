"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { rememberSidebar } from "./sidebar-cookie";

type SidebarProps = {
  initiallyCollapsed: boolean;
  logo: ReactNode;
  footer: ReactNode;
  children: ReactNode;
};

/**
 * Icons only on tablets; on larger screens the user chooses. Content adapts with
 * the `compact:` variant from globals.css.
 */
export function Sidebar({ initiallyCollapsed, logo, footer, children }: SidebarProps) {
  const t = useTranslations("Layout");
  const [isCollapsed, setIsCollapsed] = useState(initiallyCollapsed);
  const label = t(isCollapsed ? "expandMenu" : "collapseMenu");
  const Icon = isCollapsed ? PanelLeftOpen : PanelLeftClose;

  function toggle() {
    setIsCollapsed(!isCollapsed);
    rememberSidebar(!isCollapsed);
  }

  return (
    <aside
      data-sidebar={isCollapsed ? "collapsed" : "expanded"}
      className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-navy transition-[width] duration-300 ease-smooth motion-reduce:transition-none md:flex compact:w-20"
    >
      <div className="flex h-bar shrink-0 items-center justify-center overflow-hidden bg-surface">
        {logo}
      </div>
      <div className="flex flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto px-3 py-5 short:gap-4 short:py-3">
        {children}
        <div className="mt-auto flex flex-col gap-1 border-t border-white/20 pt-4 short:pt-2">
          <button
            type="button"
            onClick={toggle}
            title={label}
            className="hidden items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-white lg:flex compact:justify-center"
          >
            <Icon aria-hidden className="size-5 shrink-0" />
            <span className="whitespace-nowrap compact:sr-only">{label}</span>
          </button>
          {footer}
        </div>
      </div>
    </aside>
  );
}
