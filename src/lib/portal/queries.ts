import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// None of these take a student id: the database works out who is asking and
// refuses everyone but active students. Pages must still call requireArea first.

/** The signed-in student's own record, without the admins' notes. Null on failure. */
export const getMyProfile = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_profile");
  if (error) {
    console.error("Loading own profile failed:", error.code);
    return null;
  }
  return data;
});
