import "server-only";
import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import type { UserRole } from "@/lib/domain";
import { isAuthCookie, REMEMBER_COOKIE } from "@/lib/supabase/cookies";
import { createClient } from "@/lib/supabase/server";
import { canAccess, getLoginPath, type Area } from "./access";
import { capitalizeName } from "@/lib/names";

export type CurrentUser = { id: string; name: string; roles: UserRole[] };

/**
 * The signed-in user, confirmed by the Supabase Auth server, with the roles
 * stored in the database. Runs once per request, however often it is called.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  // Verifies the token's signature locally (the proxy does the same), instead of
  // a round trip to the Auth server on every page. Roles and status still come
  // from the database below, so they are never stale.
  const { data, error } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    // Distinguish "not signed in" from "Supabase did not answer".
    if (error && (!error.status || error.status >= 500) && error.name !== "AuthSessionMissingError") {
      throw new Error("Could not verify the session");
    }
    return null;
  }

  const id = data.claims.sub;
  const [profile, roles] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", id),
  ]);
  if (profile.error || roles.error) {
    // The code is enough to diagnose the problem and contains no user data.
    console.error("Loading the user failed:", (profile.error ?? roles.error)?.code);
    throw new Error("Could not load the user");
  }

  return {
    id,
    name: capitalizeName(profile.data?.full_name ?? ""),
    roles: roles.data.map(({ role }) => role),
  };
});

/**
 * The signed-in student's status, from the database. Null for anyone who is not a
 * student. Runs once per request.
 */
const getStudentStatus = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_student_status");
  if (error) {
    console.error("Loading the student status failed:", error.code);
    throw new Error("Could not load the student status");
  }
  return data;
});

/** Deactivated students keep their login but may not use the student area. */
const isLockedOut = async (area: Area) =>
  area === "student" && (await getStudentStatus()) !== "active";

/**
 * Starts the status query at the same time as the user query, instead of after it,
 * which saves one database round trip per page. Its outcome is read only by
 * `isLockedOut`, through the same per-request cache.
 */
const prefetchStudentStatus = (area: Area) => {
  if (area === "student") getStudentStatus().catch(() => {});
};

/**
 * Call this in every page and layout of a protected area, and before every data
 * access there. A layout alone is not enough: Next.js renders pages separately.
 */
export async function requireArea(area: Area): Promise<CurrentUser> {
  prefetchStudentStatus(area);
  const user = await getCurrentUser();
  const locale = await getLocale();
  if (!user) return redirect({ href: getLoginPath(area), locale });
  if (!canAccess(area, user.roles)) return redirect({ href: "/access-denied", locale });
  if (await isLockedOut(area)) return redirect({ href: "/account-inactive", locale });
  return user;
}

/**
 * The user if they may enter the area, otherwise null. For Server Actions and Route
 * Handlers, where `requireArea` does not work because the locale is unknown.
 */
export async function getUserForArea(area: Area): Promise<CurrentUser | null> {
  prefetchStudentStatus(area);
  const user = await getCurrentUser();
  if (!user || !canAccess(area, user.roles) || (await isLockedOut(area))) return null;
  return user;
}

/**
 * Removes the session from this browser, even if Supabase cannot be reached to
 * revoke it. Only for Server Actions and Route Handlers.
 */
export async function endSession(scope: "local" | "global" = "local") {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope });

  const cookieStore = await cookies();
  for (const { name } of cookieStore.getAll()) {
    if (isAuthCookie(name) || name === REMEMBER_COOKIE) cookieStore.delete(name);
  }
}
