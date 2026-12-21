"use server";

import type messages from "../../../messages/en.json";
import { getUserForArea } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validation/student";

export type PortalMessageKey = keyof (typeof messages)["Portal"]["messages"];

export type PortalResult = { ok: boolean; message: PortalMessageKey; id?: string };

/**
 * Saves what students may change about themselves. The database ignores anything
 * else, such as a status, level or progress, and takes the student from the session.
 */
export async function saveMyProfile(input: unknown): Promise<PortalResult> {
  const user = await getUserForArea("student");
  if (!user) return { ok: false, message: "notAllowed" };
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "invalidInput" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_my_profile", { details: parsed.data });
  if (error) {
    console.error("Saving own profile failed:", error.code);
    return { ok: false, message: "unexpected" };
  }
  if ("problem" in data) {
    return {
      ok: false,
      message: data.problem === "dateInFuture" ? "dateInFuture" : "invalidInput",
    };
  }
  return { ok: true, message: "profileSaved", id: "profile" };
}
