import "server-only";
import { hasLocale, type Locale } from "next-intl";
import { headers } from "next/headers";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export const toLocale = (value: unknown): Locale =>
  hasLocale(routing.locales, value) ? value : routing.defaultLocale;

/** Absolute URL for a link in an email. Supabase only accepts allowed URLs. */
export async function getEmailLink(
  href: "/auth/confirm" | "/auth/recovery",
  locale: Locale,
) {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const protocol =
    headerList.get("x-forwarded-proto") ??
    (process.env.NODE_ENV === "production" && !host?.startsWith("localhost")
      ? "https"
      : "http");
  const origin = process.env.SITE_URL || `${protocol}://${host}`;
  return new URL(getPathname({ href, locale }), origin).href;
}
