import type { LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

const classes =
  "flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-primary-soft";

type MenuItemProps = { icon: LucideIcon; label: string };

/** Entries of a `Dropdown`, which closes when one is chosen. */
export function MenuLink({ icon: Icon, label, href }: MenuItemProps & { href: string }) {
  return (
    <Link href={href} className={classes}>
      <Icon aria-hidden className="size-5 shrink-0" />
      {label}
    </Link>
  );
}

export function MenuButton({
  icon: Icon,
  label,
  isDanger = false,
  onClick,
}: MenuItemProps & { isDanger?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      data-closes-menu
      onClick={onClick}
      className={cn(classes, isDanger && "text-danger")}
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      {label}
    </button>
  );
}
