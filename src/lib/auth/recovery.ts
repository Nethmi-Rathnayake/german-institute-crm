import "server-only";
import { cookies } from "next/headers";
import { authCookieOptions } from "@/lib/supabase/cookies";
import { createClient } from "@/lib/supabase/server";

/**
 * Marks a session that was opened with a password reset link. Without it, anyone
 * at an unlocked computer could set a new password without knowing the old one.
 */
const RECOVERY_COOKIE = "auth-recovery";
const RECOVERY_MINUTES = 15;

export async function startRecovery(userId: string) {
  (await cookies()).set(RECOVERY_COOKIE, userId, {
    ...authCookieOptions,
    maxAge: RECOVERY_MINUTES * 60,
  });
}

export async function endRecovery() {
  (await cookies()).delete(RECOVERY_COOKIE);
}

export async function isRecovering() {
  const userId = (await cookies()).get(RECOVERY_COOKIE)?.value;
  if (!userId) return false;
  const { data } = await (await createClient()).auth.getUser();
  return data.user?.id === userId;
}
