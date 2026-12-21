import "server-only";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Opens a session from an email link and returns the user's id. Supports both
 * kinds of link: Supabase's default (`code`, which only works in the browser that
 * requested the email) and a customized template (`token_hash`, any browser).
 */
export async function openEmailLink(request: NextRequest, type: "email" | "recovery") {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  if (!code && !tokenHash) return null;

  const { auth } = await createClient();
  const { data, error } = tokenHash
    ? await auth.verifyOtp({ type, token_hash: tokenHash })
    : await auth.exchangeCodeForSession(code ?? "");
  return error ? null : (data.user?.id ?? null);
}
