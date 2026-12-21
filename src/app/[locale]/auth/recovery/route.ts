import { hasLocale } from "next-intl";
import type { NextRequest } from "next/server";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { openEmailLink } from "@/lib/auth/email-link";
import type { AuthStatus } from "@/lib/auth/messages";
import { startRecovery } from "@/lib/auth/recovery";

/** Target of the password reset link. */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/[locale]/auth/recovery">,
) {
  const { locale: value } = await params;
  const locale = hasLocale(routing.locales, value) ? value : routing.defaultLocale;

  const userId = await openEmailLink(request, "recovery");
  if (!userId) {
    const status: AuthStatus = "resetLinkExpired";
    return redirect({ href: { pathname: "/forgot-password", query: { status } }, locale });
  }
  await startRecovery(userId);
  return redirect({ href: "/reset-password", locale });
}
