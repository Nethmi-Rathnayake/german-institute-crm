import { useCallback, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import type { AuthResult } from "@/lib/auth/actions";
import type { AuthMessageKey } from "@/lib/auth/messages";

export type FormResult = { ok: boolean; message: AuthMessageKey };

/** Runs an auth Server Action, then navigates or keeps its message to show. */
export function useAuthAction() {
  const router = useRouter();
  const [result, setResult] = useState<FormResult | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);

  async function run(action: () => Promise<AuthResult>) {
    setResult(null);
    let outcome: AuthResult;
    try {
      outcome = await action();
    } catch {
      outcome = { ok: false, message: "network" };
    }
    if ("redirectTo" in outcome) {
      // Keeps the button busy until the next page is shown.
      setIsLeaving(true);
      router.replace(outcome.redirectTo);
    } else {
      setResult(outcome);
    }
    return outcome;
  }

  /** Next.js keeps visited pages alive, so call this when leaving. */
  const reset = useCallback(() => {
    setResult(null);
    setIsLeaving(false);
  }, []);

  return { run, reset, result, isLeaving };
}
