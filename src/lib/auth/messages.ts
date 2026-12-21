import type { AuthError } from "@supabase/supabase-js";
import type messages from "../../../messages/en.json";

/** Key of a result shown above or below an auth form. */
export type AuthMessageKey = keyof (typeof messages)["Auth"]["messages"];

/** Messages that a redirect may show through `?status=`. */
const STATUS_KEYS = [
  "signInToContinue",
  "linkExpired",
  "resetLinkExpired",
  "passwordUpdated",
] as const satisfies readonly AuthMessageKey[];
export type AuthStatus = (typeof STATUS_KEYS)[number];

export const parseStatus = (value: string | null) =>
  STATUS_KEYS.find((key) => key === value);

const keysByCode: Record<string, AuthMessageKey> = {
  invalid_credentials: "invalidCredentials",
  email_not_confirmed: "emailNotVerified",
  user_already_exists: "emailTaken",
  email_exists: "emailTaken",
  weak_password: "weakPassword",
  same_password: "samePassword",
  over_request_rate_limit: "tooManyRequests",
  over_email_send_rate_limit: "tooManyRequests",
  email_address_invalid: "emailRejected",
  email_address_not_authorized: "emailNotSent",
  session_not_found: "resetLinkExpired",
  session_expired: "resetLinkExpired",
  otp_expired: "linkExpired",
};

/** Turns a Supabase error into a message that reveals no internal details. */
export function getMessageKey(error: AuthError): AuthMessageKey {
  const known = error.code && keysByCode[error.code];
  if (known) return known;
  if (error.name === "AuthSessionMissingError") return "resetLinkExpired";
  if (error.status === 429) return "tooManyRequests";
  if (error.name === "AuthRetryableFetchError") return "network";
  console.error("Unexpected auth error:", error.status, error.code);
  return "unexpected";
}
