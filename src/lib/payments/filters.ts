import { z } from "zod";
import { PAYMENT_STATUSES } from "@/lib/domain";

export const PAYMENTS_PATH = "/admin/payments";
export const PAGE_SIZE = 10;

// From the URL, so anything may be in it. Invalid values fall back to the default.
const schema = z.object({
  search: z.string().trim().max(100).catch(""),
  status: z.enum(["", ...PAYMENT_STATUSES]).catch(""),
  page: z.coerce.number().int().min(1).max(1_000_000).catch(1),
});

export type PaymentFilters = z.infer<typeof schema>;

export const parsePaymentFilters = (values: Record<string, unknown>): PaymentFilters =>
  schema.parse(values);

const defaults = parsePaymentFilters({});

export const hasPaymentFilters = ({ search, status }: PaymentFilters) =>
  Boolean(search || status);

/** Query string with the leading "?", leaving out defaults. */
export function toPaymentQuery(filters: Partial<PaymentFilters>) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value !== defaults[name as keyof PaymentFilters]) query.set(name, String(value));
  }
  return query.size > 0 ? `?${query}` : "";
}
