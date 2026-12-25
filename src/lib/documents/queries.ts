import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// The database works out who is asking and refuses everyone but active students.
// Pages and route handlers must still check the area first.

/** The signed-in student's own documents, newest first, or null on failure. */
export const getMyDocuments = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_documents");
  if (error) {
    console.error("Loading own documents failed:", error.code);
    return null;
  }
  return data;
});
