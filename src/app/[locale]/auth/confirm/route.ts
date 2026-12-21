import { hasLocale } from "next-intl";
import type { NextRequest } from "next/server";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { openEmailLink } from "@/lib/auth/email-link";
import type { AuthStatus } from "@/lib/auth/messages";

/** Target of the email verification link. */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/[locale]/auth/confirm">,
) {
  const { locale: value } = await params;
  const locale = hasLocale(routing.locales, value) ? value : routing.defaultLocale;

  const userId = await openEmailLink(request, "email");
  if (userId) return redirect({ href: "/account", locale });

  // With a code, Supabase has already verified the address. Only signing in
  // failed, usually because the link was opened in another browser.
  const status: AuthStatus = request.nextUrl.searchParams.has("code")
    ? "signInToContinue"
    : "linkExpired";
  return redirect({ href: { pathname: "/login", query: { status } }, locale });
}
