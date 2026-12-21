import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import {
  authCookieOptions,
  hasSessionCookie,
  REMEMBER_COOKIE,
  withSessionLifetime,
} from "./cookies";
import { getSupabaseEnv } from "./env";

/**
 * Renews an expired session. New cookies go on the request, for the page being
 * rendered, and through `applyTo` on the response, for the browser.
 */
export async function refreshSession(request: NextRequest) {
  const newCookies: { name: string; value: string; options: CookieOptions }[] = [];
  const newHeaders: Record<string, string> = {};
  let isSignedIn = false;

  // Visitors without a session cost no request to Supabase.
  if (hasSessionCookie(request.cookies.getAll())) {
    const { url, publishableKey } = getSupabaseEnv();
    const remember = request.cookies.has(REMEMBER_COOKIE);
    const supabase = createServerClient(url, publishableKey, {
      cookieOptions: authCookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const { name, value, options } of cookiesToSet) {
            request.cookies.set(name, value);
            newCookies.push({
              name,
              value,
              options: withSessionLifetime(name, options, remember),
            });
          }
          Object.assign(newHeaders, headers);
        },
      },
    });
    // Verifies the token's signature, unlike getSession.
    const { data } = await supabase.auth.getClaims();
    isSignedIn = Boolean(data?.claims);
  }

  return {
    isSignedIn,
    applyTo(response: NextResponse) {
      for (const { name, value, options } of newCookies) {
        response.cookies.set(name, value, options);
      }
      for (const [name, value] of Object.entries(newHeaders)) {
        response.headers.set(name, value);
      }
      return response;
    },
  };
}
