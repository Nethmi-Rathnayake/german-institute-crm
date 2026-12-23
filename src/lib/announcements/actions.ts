"use server";

import { z } from "zod";
import type messages from "../../../messages/en.json";
import { getUserForArea } from "@/lib/auth/session";
import type { AnnouncementStatus } from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";
import { announcementSchema, announcementStatus } from "@/lib/validation/announcement";

// Anyone can call these functions with any arguments, so each one checks that the
// caller is an admin first and validates every input again. The database checks
// the role once more.

export type AnnouncementMessageKey = keyof (typeof messages)["Announcements"]["messages"];

export type AnnouncementResult = {
  ok: boolean;
  message: AnnouncementMessageKey;
  /** The announcement, for opening its page. */
  id?: string;
};

const fail = (message: AnnouncementMessageKey): AnnouncementResult => ({ ok: false, message });

const problems = new Set<AnnouncementMessageKey>(["notFound", "invalidInput", "unchanged"]);
const toProblem = (problem: string) =>
  fail(
    problems.has(problem as AnnouncementMessageKey)
      ? (problem as AnnouncementMessageKey)
      : "unexpected",
  );

/** Codes are enough to diagnose a problem and contain no personal data. */
function reportFailure(action: string, code: string | undefined) {
  console.error(`${action} failed:`, code);
  return fail("unexpected");
}

const isAdmin = async () => Boolean(await getUserForArea("admin"));

const savedMessage = (status: AnnouncementStatus, isNew: boolean): AnnouncementMessageKey =>
  status === "published" ? "published" : isNew ? "draftCreated" : "draftSaved";

/**
 * Creates an announcement (without an id) or changes one. `status` decides whether it
 * is saved as a draft or published.
 */
export async function saveAnnouncement(
  id: unknown,
  input: unknown,
  status: unknown,
): Promise<AnnouncementResult> {
  if (!(await isAdmin())) return fail("notAllowed");
  const announcementId = id === null ? null : z.uuid().safeParse(id).data;
  const parsed = announcementSchema.safeParse(input);
  const newStatus = announcementStatus.safeParse(status);
  if (announcementId === undefined || !parsed.success || !newStatus.success) {
    return fail("invalidInput");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_announcement", {
    title: parsed.data.title,
    content: parsed.data.content,
    announcement_date: parsed.data.announcementDate,
    new_status: newStatus.data,
    announcement_id: announcementId,
  });
  if (error) return reportFailure("Saving an announcement", error.code);
  if ("problem" in data) return toProblem(data.problem);
  return { ok: true, message: savedMessage(newStatus.data, announcementId === null), id: data.id };
}

/** Publishes, so that students see it, or unpublishes, so that they no longer do. */
export async function setAnnouncementStatus(
  id: unknown,
  status: unknown,
): Promise<AnnouncementResult> {
  if (!(await isAdmin())) return fail("notAllowed");
  const announcementId = z.uuid().safeParse(id);
  const newStatus = announcementStatus.safeParse(status);
  if (!announcementId.success || !newStatus.success) return fail("invalidInput");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_announcement_status", {
    announcement_id: announcementId.data,
    new_status: newStatus.data,
  });
  if (error) return reportFailure("Changing an announcement's status", error.code);
  if ("problem" in data) return toProblem(data.problem);
  return {
    ok: true,
    message: newStatus.data === "published" ? "published" : "unpublished",
    id: announcementId.data,
  };
}

/** Deletes an announcement for good. Students no longer see it. */
export async function deleteAnnouncement(id: unknown): Promise<AnnouncementResult> {
  if (!(await isAdmin())) return fail("notAllowed");
  const announcementId = z.uuid().safeParse(id);
  if (!announcementId.success) return fail("invalidInput");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("delete_announcement", {
    announcement_id: announcementId.data,
  });
  if (error) return reportFailure("Deleting an announcement", error.code);
  if ("problem" in data) return toProblem(data.problem);
  return { ok: true, message: "deleted" };
}
