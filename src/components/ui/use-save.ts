import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useToast } from "./toast";

type SaveResult<Message> = { ok: boolean; message: Message; id?: string };

/**
 * For forms with a page of their own: saves, then opens the details. `translate` turns
 * the message keys of the action into text.
 */
export function useSave<Message extends string>(
  translate: (message: Message | "network") => string,
) {
  const router = useRouter();
  const showToast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);

  async function save(
    action: () => Promise<SaveResult<Message>>,
    toHref: (id: string) => string,
  ) {
    setError(null);
    let result: SaveResult<Message | "network">;
    try {
      result = await action();
    } catch {
      result = { ok: false, message: "network" };
    }
    if (!result.ok || !result.id) {
      setError(translate(result.message));
      return;
    }
    // Keeps the button busy until the details are shown.
    setIsLeaving(true);
    showToast("success", translate(result.message));
    router.push(toHref(result.id));
  }

  return { save, error, isLeaving, clearError: () => setError(null) };
}
