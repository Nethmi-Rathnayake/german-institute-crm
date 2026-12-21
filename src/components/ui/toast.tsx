"use client";

import { X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Notice, type NoticeTone } from "./notice";

const VISIBLE_MS = 6000;

type Toast = { id: number; tone: NoticeTone; message: string };
type ShowToast = (tone: NoticeTone, message: string) => void;

const ToastContext = createContext<ShowToast>(() => {});

/** Shows a short message that stays visible while the next page opens. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({
  closeLabel,
  children,
}: {
  closeLabel: string;
  children: ReactNode;
}) {
  const [toast, setToast] = useState<Toast | null>(null);

  const show = useCallback<ShowToast>((tone, message) => {
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, tone, message }));
  }, []);

  useEffect(() => {
    // Errors stay until they are closed or replaced.
    if (!toast || toast.tone === "error") return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        // Away from the buttons of a form, which are at the bottom right.
        className="pointer-events-none fixed inset-x-4 top-20 z-40 mx-auto max-w-96 lg:top-auto lg:bottom-4"
      >
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-auto rounded-sm shadow-lg motion-safe:animate-rise"
          >
            <Notice tone={toast.tone}>
              <div className="flex items-start justify-between gap-3">
                {toast.message}
                <button
                  type="button"
                  aria-label={closeLabel}
                  onClick={() => setToast(null)}
                  className="-m-1.5 shrink-0 rounded-sm p-1.5 hover:bg-white/60"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </div>
            </Notice>
          </div>
        )}
      </div>
    </ToastContext>
  );
}
