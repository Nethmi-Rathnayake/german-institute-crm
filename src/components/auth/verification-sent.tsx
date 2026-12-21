import { useEffect, useRef } from "react";
import { FormMessage } from "./form-message";
import { ResendVerification } from "./resend-verification";

/** Replaces the registration form once the verification email is on its way. */
export function VerificationSent({ email }: { email: string }) {
  const ref = useRef<HTMLDivElement>(null);

  // The submit button is gone, so give keyboard and screen reader users a place.
  useEffect(() => ref.current?.focus(), []);

  return (
    <div ref={ref} tabIndex={-1} className="flex flex-col gap-4 outline-none">
      <FormMessage tone="success" message="verificationSent" />
      <p className="text-center font-semibold break-words">{email}</p>
      <ResendVerification email={email} />
    </div>
  );
}
