import { z } from "zod";
import { ANNOUNCEMENT_STATUSES } from "@/lib/domain";

export const ANNOUNCEMENTS_PATH = "/admin/announcements";
export const PAGE_SIZE = 10;

// From the URL, so anything may be in it. Invalid values fall back to the default.
const schema = z.object({
  search: z.string().trim().max(100).catch(""),
  status: z.enum(["", ...ANNOUNCEMENT_STATUSES]).catch(""),
  page: z.coerce.number().int().min(1).max(1_000_000).catch(1),
});

export type AnnouncementFilters = z.infer<typeof schema>;

export const parseAnnouncementFilters = (values: Record<string, unknown>): AnnouncementFilters =>
  schema.parse(values);

const defaults = parseAnnouncementFilters({});

export const hasAnnouncementFilters = ({ search, status }: AnnouncementFilters) =>
  Boolean(search || status);

/** Query string with the leading "?", leaving out defaults. */
export function toAnnouncementQuery(filters: Partial<AnnouncementFilters>) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value !== defaults[name as keyof AnnouncementFilters]) query.set(name, String(value));
  }
  return query.size > 0 ? `?${query}` : "";
}
