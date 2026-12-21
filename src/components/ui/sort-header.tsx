import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

type SortHeaderProps<Column extends string> = {
  column: Column;
  /** The current sorting: a column, with a leading "-" for descending order. */
  sort: string;
  getHref: (sort: Column | `-${Column}`) => string;
  children: ReactNode;
};

/** Table heading that sorts by its column, and in reverse on the second click. */
export function SortHeader<Column extends string>({
  column,
  sort,
  getHref,
  children,
}: SortHeaderProps<Column>) {
  const isAscending = sort === column;
  const isDescending = sort === `-${column}`;
  const Icon = isAscending ? ArrowUp : isDescending ? ArrowDown : ArrowUpDown;

  return (
    <th
      scope="col"
      aria-sort={isAscending ? "ascending" : isDescending ? "descending" : undefined}
      className="px-3 py-2.5"
    >
      <Link
        href={getHref(isAscending ? `-${column}` : column)}
        className="inline-flex items-center gap-1.5 py-1 hover:text-primary"
      >
        {children}
        <Icon aria-hidden className="size-3.5 shrink-0" />
      </Link>
    </th>
  );
}
