import "server-only";
import { cache } from "react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSort, PAGE_SIZE, type StudentFilters } from "./filters";

// The admin functions refuse anyone but admins. Pages must still call requireArea
// first, to send others to the right place.

/** Codes are enough to diagnose a problem and contain no personal data. */
const report = (what: string, code: string | undefined) => {
  console.error(`Loading ${what} failed:`, code);
  return null;
};

/** The active German levels, in order. Open to everyone, for registration. */
export const getLevels = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_levels");
  return error ? report("the levels", error.code) : data;
});

/** One page of students, or null if it could not be loaded. */
export async function getStudents(filters: StudentFilters) {
  const { column, isDescending } = getSort(filters);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_students", {
    search: filters.search,
    with_status: filters.status || null,
    with_level: filters.level || null,
    sort_by: column,
    descending: isDescending,
    page_number: filters.page,
    page_size: PAGE_SIZE,
  });
  return error ? report("the students", error.code) : data;
}

/** Null if there is no such student, undefined if loading failed. */
export const getStudent = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_student", { student_id: id });
  if (error) {
    report("a student", error.code);
    return undefined;
  }
  return data;
});

export async function getAdminOverview() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_admin_overview");
  return error ? report("the overview", error.code) : data;
}
