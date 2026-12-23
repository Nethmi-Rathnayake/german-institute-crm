"use server";

import { cookies } from "next/headers";
import { authCookieOptions, REMEMBER_COOKIE } from "@/lib/supabase/cookies";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";
import { canAccess, getLoginDestination, getLoginPath, type Area } from "./access";
import { getEmailLink, toLocale } from "./email-url";
import { getMessageKey, type AuthMessageKey } from "./messages";
import { endRecovery, isRecovering } from "./recovery";
import { getLevels } from "@/lib/students/queries";
import { endSession, getCurrentUser } from "./session";
import { capitalizeName } from "@/lib/names";

// Anyone can call these functions with any arguments, so every input is typed
// as unknown and validated here again.

export type AuthResult =
  | { ok: true; redirectTo: string }
  | { ok: true; message: AuthMessageKey }
  | { ok: false; message: AuthMessageKey };

const REMEMBER_SECONDS = 400 * 24 * 60 * 60;

const fail = (message: AuthMessageKey): AuthResult => ({ ok: false, message });

/**
 * Lets the session just opened continue only if the account may enter the area of
 * the login page used. Roles come from the database, never from the form. The
 * student login page also lets admins in, and sends them to the admin area. Any
 * other account is signed out again at once and told which login page is its own.
 */
async function finishLogin(next: unknown, area: Area): Promise<AuthResult> {
  try {
    const roles = (await getCurrentUser())?.roles ?? [];
    const requested = typeof next === "string" ? next : null;
    if (canAccess(area, roles)) {
      return { ok: true, redirectTo: getLoginDestination(requested, area) };
    }
    if (area === "student" && canAccess("admin", roles)) {
      return { ok: true, redirectTo: getLoginDestination(requested, "admin") };
    }
    await endSession();
    if (area === "admin" && canAccess("student", roles)) return fail("useStudentLogin");
    return fail("noRole");
  } catch {
    await endSession();
    return fail("unexpected");
  }
}

async function signIn(input: unknown, next: unknown, area: Area): Promise<AuthResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return fail("invalidInput");
  const { email, password, remember } = parsed.data;

  // Before signing in, because the session cookies depend on it.
  const cookieStore = await cookies();
  if (remember) {
    cookieStore.set(REMEMBER_COOKIE, "1", {
      ...authCookieOptions,
      maxAge: REMEMBER_SECONDS,
    });
  } else {
    cookieStore.delete(REMEMBER_COOKIE);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return fail(getMessageKey(error));
  return finishLogin(next, area);
}

/** Login for students, which also lets admins in and sends them to the admin area. */
export async function login(input: unknown, next: unknown): Promise<AuthResult> {
  return signIn(input, next, "student");
}

/**
 * Login for the admin portal, for admins only. It answers differently for student
 * accounts only once the password was right, so it reveals nothing about addresses.
 */
export async function loginAsAdmin(input: unknown, next: unknown): Promise<AuthResult> {
  return signIn(input, next, "admin");
}

export async function register(input: unknown, locale: unknown): Promise<AuthResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return fail("invalidInput");
  const { email, password, fullName, phone, level } = parsed.data;
  // The database would ignore an unknown level, but the student must choose one.
  const levels = await getLevels();
  if (!levels) return fail("unexpected");
  if (!levels.some(({ code }) => code === level.toUpperCase())) return fail("invalidInput");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Read by a database trigger, which always assigns the student role.
      data: { full_name: capitalizeName(fullName), phone, level: level.toUpperCase(), terms_accepted: true },
      emailRedirectTo: await getEmailLink("/auth/confirm", toLocale(locale)),
    },
  });
  if (error) return fail(getMessageKey(error));
  // For a registered address, Supabase returns a made-up user without identities.
  if (data.user?.identities?.length === 0) return fail("emailTaken");
  // Only if email verification is turned off in Supabase.
  // New accounts are always students.
  if (data.session) return finishLogin(null, "student");
  return { ok: true, message: "verificationSent" };
}

export async function resendVerification(
  email: unknown,
  locale: unknown,
): Promise<AuthResult> {
  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) return fail("invalidInput");

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: await getEmailLink("/auth/confirm", toLocale(locale)) },
  });
  if (error) return fail(getMessageKey(error));
  return { ok: true, message: "verificationResent" };
}

export async function requestPasswordReset(
  input: unknown,
  locale: unknown,
): Promise<AuthResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return fail("invalidInput");

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: await getEmailLink("/auth/recovery", toLocale(locale)),
  });
  if (error) {
    const key = getMessageKey(error);
    // Only these say nothing about the address. Other errors, such as the limit
    // on emails per address, occur for registered addresses only.
    if (key === "network" || error.code === "over_request_rate_limit") return fail(key);
  }
  return { ok: true, message: "resetRequested" };
}

export async function updatePassword(input: unknown): Promise<AuthResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return fail("invalidInput");
  if (!(await isRecovering())) return fail("resetLinkExpired");

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return fail(getMessageKey(error));

  const user = await getCurrentUser().catch(() => null);
  const loginPath = getLoginPath(
    user && canAccess("admin", user.roles) ? "admin" : undefined,
  );

  // Also signs out anyone else who knew the old password.
  await endRecovery();
  await endSession("global");
  return { ok: true, redirectTo: `${loginPath}?status=passwordUpdated` };
}

export async function logout() {
  await endRecovery();
  await endSession();
}
