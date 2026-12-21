import { useState, useTransition } from "react";
import { useToast } from "./toast";

type ActionResult<Message> = { ok: boolean; message: Message };

type Options = {
  /** Shows a failure as `error` in place, e.g. in an open dialog, not as a toast. */
  inPlace?: boolean;
  onSuccess: () => void;
};

/**
 * Runs a Server Action, announces its result and stays busy until the page shows
 * the change. `translate` turns the message keys of the action into text.
 */
export function useAction<Message extends string>(
  translate: (message: Message | "network") => string,
) {
  const showToast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(
    action: () => Promise<ActionResult<Message>>,
    { inPlace = false, onSuccess }: Options,
  ) {
    setError(null);
    startTransition(async () => {
      let result: ActionResult<Message | "network">;
      try {
        result = await action();
      } catch {
        result = { ok: false, message: "network" };
      }
      const text = translate(result.message);
      if (result.ok) {
        showToast("success", text);
        startTransition(onSuccess);
      } else if (inPlace) {
        setError(text);
      } else {
        showToast("error", text);
      }
    });
  }

  return { run, isPending, error, clearError: () => setError(null) };
}
