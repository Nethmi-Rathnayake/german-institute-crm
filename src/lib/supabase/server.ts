import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { authCookieOptions, REMEMBER_COOKIE, withSessionLifetime } from "./cookies";
import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

/**
 * Supabase client for server code, acting as the signed-in user. Create one per
 * request; never share it.
 */
export async function createClient() {
  // Supabase reads the clock, which Next.js forbids while it prepares a prefetch.
  await io();
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabaseEnv();

  return createServerClient<Database>(url, publishableKey, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          const remember = cookieStore.has(REMEMBER_COOKIE);
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, withSessionLifetime(name, options, remember));
          }
        } catch {
          // Server Components cannot write cookies. The proxy has already
          // refreshed the session, so nothing is lost.
        }
      },
    },
  });
}
