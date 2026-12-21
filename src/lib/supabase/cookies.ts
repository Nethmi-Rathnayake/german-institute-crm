import type { CookieOptions } from "@supabase/ssr";

/** Present when the user chose "Remember me". */
export const REMEMBER_COOKIE = "auth-remember";

/** Scripts in the page cannot read the session. */
export const authCookieOptions = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
} as const;

export const isAuthCookie = (name: string) => /^sb-.+-auth-token/.test(name);

/** Proves that an email link is opened in the browser that requested it. */
const isCodeVerifier = (name: string) => name.includes("-code-verifier");

export const hasSessionCookie = (cookies: { name: string }[]) =>
  cookies.some(({ name }) => isAuthCookie(name) && !isCodeVerifier(name));

/**
 * Supabase always asks for long-lived cookies. Without "Remember me", drop the
 * lifetime so that the session ends with the browser.
 */
export function withSessionLifetime(
  name: string,
  options: CookieOptions,
  remember: boolean,
): CookieOptions {
  if (remember || options.maxAge === 0 || isCodeVerifier(name)) return options;
  return { ...options, maxAge: undefined, expires: undefined };
}
