import type { ReactNode } from "react";
import { SortHeader } from "./sort-header";

export type Column<Item, Sort extends string = string> = {
  label: string;
  /** Makes the heading sort by this. */
  sort?: Sort;
  /** Width class. Columns without one share the rest of the width. */
  width?: string;
  cell: (item: Item) => ReactNode;
};

type DataTableProps<Item, Sort extends string> = {
  /** Accessible name. */
  label: string;
  items: Item[];
  /** The first column, which is the heading of each entry in the list. */
  title: Column<Item, Sort>;
  columns: Column<Item, Sort>[];
  /** Width class of the actions column: wide enough for its button, in both languages. */
  actions?: { label: string; width?: string; cell: (item: Item) => ReactNode };
  sorting?: { current: string; getHref: (sort: Sort | `-${Sort}`) => string };
};

/** A table on large screens, and a list where its columns would not fit. */
export function DataTable<Item extends { id: string }, Sort extends string = string>({
  label,
  items,
  title,
  columns,
  actions,
  sorting,
}: DataTableProps<Item, Sort>) {
  const all = [title, ...columns];

  return (
    <>
      <table className="hidden w-full table-fixed text-left text-sm xl:table">
        <caption className="sr-only">{label}</caption>
        <colgroup>
          {all.map(({ label: name, width }) => (
            <col key={name} className={width} />
          ))}
          {actions && <col className={actions.width ?? "w-32"} />}
        </colgroup>
        <thead className="border-b border-border bg-background text-xs font-semibold text-muted">
          <tr>
            {all.map(({ label: name, sort }) =>
              sort && sorting ? (
                <SortHeader
                  key={name}
                  column={sort}
                  sort={sorting.current}
                  getHref={sorting.getHref}
                >
                  {name}
                </SortHeader>
              ) : (
                <th key={name} scope="col" className="px-3 py-2.5">
                  {name}
                </th>
              ),
            )}
            {actions && (
              <th scope="col" className="px-3 py-2.5 text-right">
                {actions.label}
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr key={item.id} className="transition-colors hover:bg-background">
              <th scope="row" className="px-3 py-2.5 font-normal wrap-anywhere">
                {title.cell(item)}
              </th>
              {columns.map(({ label: name, cell }) => (
                <td key={name} className="px-3 py-2.5 wrap-anywhere">
                  {cell(item)}
                </td>
              ))}
              {actions && <td className="px-3 py-2 text-right">{actions.cell(item)}</td>}
            </tr>
          ))}
        </tbody>
      </table>

      <ul aria-label={label} className="divide-y divide-border xl:hidden">
        {items.map((item) => (
          <li key={item.id} className="p-4 text-sm">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1 wrap-anywhere">{title.cell(item)}</div>
              {actions?.cell(item)}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 md:grid-cols-4">
              {columns.map(({ label: name, cell }) => (
                <div key={name} className="min-w-0">
                  <dt className="text-xs text-muted">{name}</dt>
                  <dd className="mt-0.5 wrap-anywhere">{cell(item)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
