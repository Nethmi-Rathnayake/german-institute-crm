import "server-only";
import { cache } from "react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE, type AnnouncementFilters } from "./filters";

// The database decides who may see what: admins every announcement, active students
// only the published ones. Pages must still call requireArea first.

const report = (what: string, code: string | undefined) => {
  console.error(`Loading ${what} failed:`, code);
  return null;
};

/** One page of announcements for admins, or null if it could not be loaded. */
export async function getAnnouncements(filters: AnnouncementFilters) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_announcements", {
    search: filters.search,
    with_status: filters.status || null,
    page_number: filters.page,
    page_size: PAGE_SIZE,
  });
  return error ? report("the announcements", error.code) : data;
}

/** For admins. Null if there is no such announcement, undefined if loading failed. */
export const getAnnouncement = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_announcement", { announcement_id: id });
  if (error) {
    report("an announcement", error.code);
    return undefined;
  }
  return data;
});

/**
 * Published announcements for the signed-in student, newest first: all of them, or the
 * newest `count`. Null if they could not be loaded.
 */
export const getMyAnnouncements = cache(async (count?: number) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_announcements", {
    max_count: count ?? null,
  });
  return error ? report("own announcements", error.code) : data;
});

/** For students. Null if it is not published or missing, undefined if loading failed. */
export const getMyAnnouncement = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_announcement", { announcement_id: id });
  if (error) {
    report("an announcement", error.code);
    return undefined;
  }
  return data;
});
