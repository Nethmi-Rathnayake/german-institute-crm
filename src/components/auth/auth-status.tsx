"use client";

import { useSearchParams } from "next/navigation";
import { parseStatus } from "@/lib/auth/messages";
import { FormMessage } from "./form-message";

/** Message passed by a redirect, e.g. from an expired email link. */
export function AuthStatus() {
  const status = parseStatus(useSearchParams().get("status"));
  if (!status) return null;

  return (
    <div role="status" className="mb-6">
      <FormMessage
        tone={status === "passwordUpdated" ? "success" : "error"}
        message={status}
      />
    </div>
  );
}
