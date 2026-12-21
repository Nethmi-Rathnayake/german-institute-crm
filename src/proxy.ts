import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { getArea, getLoginPath, isLoginPath } from "./lib/auth/access";
import { refreshSession } from "./lib/supabase/proxy";

const handleI18nRouting = createMiddleware(routing);

/**
 * Early redirects for convenience. The proxy does not know roles; the real checks
 * are `requireArea` in every protected page and Row Level Security.
 */
function getAuthRedirect(request: NextRequest, isSignedIn: boolean) {
  // Server Actions are POST requests and check the session themselves.
  if (request.method !== "GET" && request.method !== "HEAD") return null;

  const { pathname } = request.nextUrl;
  const segment = pathname.split("/")[1];
  const prefix = hasLocale(routing.locales, segment) ? `/${segment}` : "";
  const path = pathname.slice(prefix.length) || "/";

  const area = getArea(path);
  if (!isSignedIn && area) {
    const url = new URL(prefix + getLoginPath(area), request.url);
    url.searchParams.set("next", path);
    return url;
  }
  if (isSignedIn && (isLoginPath(path) || path === "/register")) {
    const url = new URL(`${prefix}/account`, request.url);
    // Where to log in again, should the session turn out to be revoked.
    if (path === getLoginPath("admin")) url.searchParams.set("area", "admin");
    return url;
  }
  return null;
}

export default async function proxy(request: NextRequest) {
  // First, because it may put renewed cookies on the request.
  const session = await refreshSession(request);
  const target = getAuthRedirect(request, session.isSignedIn);
  return session.applyTo(
    target ? NextResponse.redirect(target) : handleI18nRouting(request),
  );
}

export const config = {
  // Skip API routes, Next.js internals and files with an extension.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
