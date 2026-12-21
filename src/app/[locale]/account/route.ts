import { hasLocale } from "next-intl";
import type { NextRequest } from "next/server";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getHomePath, getLoginPath } from "@/lib/auth/access";
import { endSession, getCurrentUser } from "@/lib/auth/session";

/** Sends signed-in users to the dashboard for their role. */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/[locale]/account">,
) {
  const { locale: value } = await params;
  const locale = hasLocale(routing.locales, value) ? value : routing.defaultLocale;

  const user = await getCurrentUser();
  if (!user) {
    // Remove a revoked session, or the proxy would send the user back here.
    await endSession();
    const isAdmin = request.nextUrl.searchParams.get("area") === "admin";
    return redirect({ href: getLoginPath(isAdmin ? "admin" : undefined), locale });
  }
  return redirect({ href: getHomePath(user.roles) ?? "/access-denied", locale });
}
