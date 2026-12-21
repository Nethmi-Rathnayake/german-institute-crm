"use server";

import { z } from "zod";
import type messages from "../../../messages/en.json";
import { getUserForArea } from "@/lib/auth/session";
import { STUDENT_STATUSES } from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";
import { progressSchema, studentSchema } from "@/lib/validation/student";

// Anyone can call these functions with any arguments, so each one checks the
// caller's role first and validates every input again. The database checks the
// role once more.

export type StudentMessageKey = keyof (typeof messages)["Students"]["messages"];

export type StudentResult = {
  ok: boolean;
  message: StudentMessageKey;
  /** The student, for opening their page. */
  id?: string;
};

const fail = (message: StudentMessageKey): StudentResult => ({ ok: false, message });

const isAdmin = async () => Boolean(await getUserForArea("admin"));

/** Codes are enough to diagnose a problem and contain no personal data. */
function reportFailure(action: string, code: string | undefined) {
  console.error(`${action} failed:`, code);
  return fail("unexpected");
}

const problems = new Set<StudentMessageKey>(["notFound", "levelNotFound", "invalidInput"]);

export async function updateStudent(id: unknown, input: unknown): Promise<StudentResult> {
  if (!(await isAdmin())) return fail("notAllowed");
  const studentId = z.uuid().safeParse(id);
  const parsed = studentSchema.safeParse(input);
  if (!studentId.success || !parsed.success) return fail("invalidInput");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_student", {
    student_id: studentId.data,
    details: parsed.data,
  });
  if (error) return reportFailure("Saving a student", error.code);
  return data ? { ok: true, message: "saved", id: studentId.data } : fail("notFound");
}

/** Activates or deactivates. A deactivated student can no longer use the student area. */
export async function setStudentStatus(
  id: unknown,
  status: unknown,
): Promise<StudentResult> {
  if (!(await isAdmin())) return fail("notAllowed");
  const studentId = z.uuid().safeParse(id);
  const newStatus = z.enum(STUDENT_STATUSES).safeParse(status);
  if (!studentId.success || !newStatus.success) return fail("invalidInput");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_student_status", {
    student_id: studentId.data,
    new_status: newStatus.data,
  });
  if (error) return reportFailure("Changing a student's status", error.code);
  if (!data) return fail("notFound");
  return { ok: true, message: newStatus.data === "active" ? "activated" : "deactivated" };
}

/** Level and progress. Records which admin changed them and when. */
export async function saveStudentProgress(
  id: unknown,
  input: unknown,
): Promise<StudentResult> {
  if (!(await isAdmin())) return fail("notAllowed");
  const studentId = z.uuid().safeParse(id);
  const parsed = progressSchema.safeParse(input);
  if (!studentId.success || !parsed.success) return fail("invalidInput");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_student_progress", {
    student_id: studentId.data,
    level_id: parsed.data.levelId,
    progress: parsed.data.progress,
    note: parsed.data.note,
  });
  if (error) return reportFailure("Saving progress", error.code);
  if ("problem" in data) {
    const problem = data.problem as StudentMessageKey;
    return fail(problems.has(problem) ? problem : "unexpected");
  }
  return { ok: true, message: "progressSaved", id: studentId.data };
}
