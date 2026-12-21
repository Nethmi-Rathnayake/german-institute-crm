"use client";

import { ChevronDown } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { createContext, Suspense, useContext, useId, useState, type ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { isWithin, navClasses } from "./nav-link";

type GroupItem = { href: string; label: string; icon: ReactNode };

/** Which group is open: undefined follows the current page, null closes all. */
const OpenGroup = createContext<{
  open: string | null | undefined;
  setOpen: (id: string | null) => void;
}>({ open: undefined, setOpen: () => {} });

/** Lets only one group of the menu be open at a time. */
export function NavAccordion({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<{ path: string; open?: string | null }>({
    path: pathname,
  });
  // After a navigation, the group of the new page opens again.
  if (state.path !== pathname) setState({ path: pathname });

  return (
    <OpenGroup.Provider
      value={{ open: state.open, setOpen: (open) => setState({ path: pathname, open }) }}
    >
      {children}
    </OpenGroup.Provider>
  );
}

/**
 * The entry that marks the current page: the one whose address and query match it
 * most closely. "Pending" (?status=pending) wins over "All" on the same page.
 */
function findCurrent(items: GroupItem[], pathname: string, params: URLSearchParams | null) {
  let current: string | undefined;
  let best = -1;
  for (const { href } of items) {
    const [path, query = ""] = href.split("?");
    const wanted = [...new URLSearchParams(query)];
    if (
      !isWithin(pathname, path) ||
      // Without the query, only entries without one can match.
      (params ? wanted.some(([key, value]) => params.get(key) !== value) : wanted.length > 0)
    ) {
      continue;
    }
    const score = wanted.length * 1000 + path.length;
    if (score > best) [current, best] = [href, score];
  }
  return current;
}

type NavGroupProps = { id: string; label: string; icon: ReactNode; items: GroupItem[] };

/** A sidebar entry that opens its pages below it, with an arrow showing its state. */
export function NavGroup(props: NavGroupProps) {
  // Reading the query keeps a prerendered page from rendering it on the server:
  // without a boundary of its own, the whole layout would fall back to the browser.
  // Until the query is known, the group goes by the address alone.
  return (
    <Suspense fallback={<GroupView {...props} params={null} />}>
      <GroupWithQuery {...props} />
    </Suspense>
  );
}

function GroupWithQuery(props: NavGroupProps) {
  return <GroupView {...props} params={useSearchParams()} />;
}

/** params null: the query is not known yet. */
function GroupView({
  id,
  label,
  icon,
  items,
  params,
}: NavGroupProps & { params: URLSearchParams | null }) {
  const pathname = usePathname();
  const { open, setOpen } = useContext(OpenGroup);
  const listId = useId();
  const current = findCurrent(items, pathname, params);
  const isOpen = open === undefined ? current !== undefined : open === id;

  return (
    <>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setOpen(isOpen ? null : id)}
        className={cn(navClasses("sidebar", current !== undefined), "w-full text-left")}
      >
        {icon}
        <span className="whitespace-nowrap compact:sr-only">{label}</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "ml-auto size-4 shrink-0 motion-safe:transition-transform motion-safe:duration-300 ease-smooth compact:ml-0 compact:size-3",
            isOpen && "rotate-180",
          )}
        />
      </button>
      {/* Animating the row height from 0fr to 1fr slides the pages open and shut. */}
      <div
        id={listId}
        inert={!isOpen}
        className={cn(
          "grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-300 ease-smooth",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <ul className="mt-1 ml-5 flex flex-col gap-0.5 border-l border-white/25 pl-2 compact:ml-0 compact:border-l-0 compact:pl-0">
            {items.map(({ href, label: itemLabel, icon: itemIcon }) => (
              <li key={href} title={itemLabel}>
                <Link
                  href={href}
                  aria-current={href === current ? "page" : undefined}
                  className={navClasses("sidebarChild", href === current)}
                >
                  {itemIcon}
                  <span className="whitespace-nowrap compact:sr-only">{itemLabel}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
