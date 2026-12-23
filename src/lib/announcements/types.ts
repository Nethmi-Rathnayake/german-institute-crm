import type { AnnouncementStatus } from "@/lib/domain";

/** As the admin functions return it. Times are ISO strings, the date is "2026-12-31". */
export type Announcement = {
  id: string;
  title: string;
  content: string;
  announcementDate: string;
  status: AnnouncementStatus;
  /** When it was last published. Null while it is a draft. */
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Names of the admins who wrote it and changed it last. */
  createdBy: string | null;
  updatedBy: string | null;
};

export type AnnouncementList = {
  items: Announcement[];
  matches: number;
  page: number;
  /** All drafts and all published announcements, regardless of the filters. */
  drafts: number;
  published: number;
};

/** A published announcement, as students see it. */
export type MyAnnouncement = Pick<
  Announcement,
  "id" | "title" | "content" | "announcementDate" | "updatedAt"
> & { publishedAt: string };
