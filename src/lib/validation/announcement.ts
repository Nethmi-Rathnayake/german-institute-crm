import { z } from "zod";
import type messages from "../../../messages/en.json";
import { ANNOUNCEMENT_STATUSES } from "@/lib/domain";

/** Message keys from `Announcements.errors`. */
export type AnnouncementErrorKey = keyof (typeof messages)["Announcements"]["errors"];
const key = (name: AnnouncementErrorKey) => name;

/** Limits as in the table `announcements`. */
export const TITLE_MAX = 200;
export const CONTENT_MAX = 10_000;

export const announcementSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, key("titleRequired"))
    .max(TITLE_MAX, key("titleTooLong")),
  content: z
    .string()
    .trim()
    .min(1, key("contentRequired"))
    .max(CONTENT_MAX, key("contentTooLong")),
  announcementDate: z.iso
    .date(key("dateInvalid"))
    .refine((value) => value >= "2000-01-01" && value <= "2100-12-31", key("dateInvalid")),
});

export type AnnouncementFormValues = z.input<typeof announcementSchema>;

export const announcementStatus = z.enum(ANNOUNCEMENT_STATUSES);
