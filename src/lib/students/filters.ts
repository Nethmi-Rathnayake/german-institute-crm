import { z } from "zod";
import { STUDENT_STATUSES } from "@/lib/domain";

export const PAGE_SIZE = 10;

/** The student list and the progress list share these filters. */
export const STUDENTS_PATH = "/admin/students";
export const PROGRESS_PATH = "/admin/progress";
export type StudentListPath = typeof STUDENTS_PATH | typeof PROGRESS_PATH;

export const SORT_COLUMNS = ["number", "name", "registered", "level", "progress", "status"] as const;
export type SortColumn = (typeof SORT_COLUMNS)[number];

const DEFAULT_SORT = "-registered";
export const SORT_VALUES = SORT_COLUMNS.flatMap(
  (column) => [column, `-${column}`] as const,
);

// From the URL, so anything may be in it. Invalid values fall back to the default.
const schema = z.object({
  search: z.string().trim().max(100).catch(""),
  status: z.enum(["", ...STUDENT_STATUSES]).catch(""),
  /** The id of a level. */
  level: z.union([z.literal(""), z.uuid()]).catch(""),
  /** A column, with a leading "-" for descending order. */
  sort: z.enum(SORT_VALUES).catch(DEFAULT_SORT),
  page: z.coerce.number().int().min(1).max(1_000_000).catch(1),
});

export type StudentFilters = z.infer<typeof schema>;

export const parseFilters = (values: Record<string, unknown>): StudentFilters =>
  schema.parse(values);

const defaults = parseFilters({});

export const hasFilters = ({ search, status, level }: StudentFilters) =>
  Boolean(search || status || level);

/** Query string with the leading "?", leaving out defaults. */
export function toQuery(filters: Partial<StudentFilters>) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value !== defaults[name as keyof StudentFilters]) query.set(name, String(value));
  }
  return query.size > 0 ? `?${query}` : "";
}

export const getSort = ({ sort }: StudentFilters) => ({
  column: sort.replace("-", "") as SortColumn,
  isDescending: sort.startsWith("-"),
});
