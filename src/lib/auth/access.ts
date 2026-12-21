import type { UserRole } from "@/lib/domain";

/** Who may enter each protected area. The area is also the first path segment. */
const AREA_ROLES = {
  admin: ["admin"],
  student: ["student"],
} as const satisfies Record<string, readonly UserRole[]>;

export type Area = keyof typeof AREA_ROLES;

// In order of precedence, for people with more than one role.
const areas = Object.keys(AREA_ROLES) as Area[];

const ADMIN_LOGIN_PATH = "/admin/login";

/** The protected area a path belongs to. The admin login page is open to all. */
export const getArea = (pathname: string) =>
  pathname === ADMIN_LOGIN_PATH
    ? undefined
    : areas.find((area) => pathname === `/${area}` || pathname.startsWith(`/${area}/`));

export const getLoginPath = (area?: Area) =>
  area === "admin" ? ADMIN_LOGIN_PATH : "/login";

export const isLoginPath = (pathname: string) =>
  pathname === "/login" || pathname === ADMIN_LOGIN_PATH;

/**
 * Admins registered as students first, so they also have the student role. The
 * student area is only for accounts whose only role is student, as in the database.
 */
export const canAccess = (area: Area, roles: readonly UserRole[]) =>
  AREA_ROLES[area].some((role) => roles.includes(role)) &&
  (area !== "student" || !roles.includes("admin"));

/** The dashboard for these roles, or undefined without any role. */
export function getHomePath(roles: readonly UserRole[]) {
  const area = areas.find((candidate) => canAccess(candidate, roles));
  return area && `/${area}/dashboard`;
}

/**
 * Where a login page sends a user who may enter its area. `requested` comes from the
 * URL, so it is only used if it is a plain path within that same area. This rules
 * out redirects to other websites, and into the other area.
 */
export function getLoginDestination(requested: string | null | undefined, area: Area) {
  if (requested && /^(\/[a-z0-9-]+)+$/.test(requested) && getArea(requested) === area) {
    return requested;
  }
  return `/${area}/dashboard`;
}
