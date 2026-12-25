import { z } from "zod";
import type messages from "../../../messages/en.json";
import { getToday } from "@/config/institute";
import { GENDERS, STUDENT_STATUSES } from "@/lib/domain";
import { fullName, normalizePhone, PHONE_PATTERN, type AuthErrorKey } from "./auth";

/** Message keys from `Students.errors`, or from `Auth.errors` for shared fields. */
export type StudentErrorKey = keyof (typeof messages)["Students"]["errors"];
const key = (name: StudentErrorKey) => name;
const authKey = (name: AuthErrorKey) => name;

// Empty means "not given". The database stores null for it.
const optionalText = (max: number, message: StudentErrorKey) =>
  z.string().trim().max(max, key(message));

const optionalPhone = z
  .string()
  .transform(normalizePhone)
  .refine((value) => value === "" || PHONE_PATTERN.test(value), authKey("phoneInvalid"));

const optionalDate = z
  .union([z.literal(""), z.iso.date()], key("dateInvalid"))
  .refine((value) => value === "" || value >= "1900-01-01", key("dateInvalid"));

/**
 * What an admin may change. Has no role, email, level, progress or student number
 * on purpose: level and progress have their own form.
 */
export const studentSchema = z.object({
  fullName,
  phone: optionalPhone,
  dateOfBirth: optionalDate.refine((value) => value <= getToday(), key("dateInFuture")),
  gender: z.enum(["", ...GENDERS]),
  address: optionalText(300, "addressTooLong"),
  enrollmentDate: optionalDate,
  status: z.enum(STUDENT_STATUSES),
  emergencyContactName: optionalText(100, "nameTooLong"),
  emergencyContactPhone: optionalPhone,
  notes: optionalText(2000, "notesTooLong"),
});

export type StudentFormValues = z.input<typeof studentSchema>;

/** A four-digit year, or empty. */
const optionalYear = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      (/^\d{4}$/.test(value) && Number(value) >= 1950 && Number(value) <= Number(getToday().slice(0, 4))),
    key("yearInvalid"),
  );

/**
 * What students may change about themselves. Status, number, level, progress,
 * enrollment date and notes stay with the admins.
 */
export const profileSchema = studentSchema
  .pick({
    fullName: true,
    phone: true,
    dateOfBirth: true,
    gender: true,
    address: true,
    emergencyContactName: true,
    emergencyContactPhone: true,
  })
  .extend({
    nameWithInitials: optionalText(100, "nameTooLong"),
    nationality: optionalText(80, "textTooLong"),
    whatsapp: optionalPhone,
    city: optionalText(80, "textTooLong"),
    district: optionalText(80, "textTooLong"),
    postalCode: optionalText(20, "textTooLong"),
    country: optionalText(80, "textTooLong"),
    emergencyContactRelationship: optionalText(60, "textTooLong"),
    highestQualification: optionalText(100, "textTooLong"),
    institutionName: optionalText(150, "textTooLong"),
    olYear: optionalYear,
    olResults: optionalText(300, "resultsTooLong"),
    alYear: optionalYear,
    alStream: optionalText(80, "textTooLong"),
    alResults: optionalText(300, "resultsTooLong"),
    degreeDetails: optionalText(1000, "detailsTooLong"),
    workExperience: optionalText(2000, "notesTooLong"),
  });

export type ProfileFormValues = z.input<typeof profileSchema>;

/** Level and progress, set by admins only. */
export const progressSchema = z.object({
  levelId: z.uuid(key("levelRequired")),
  progress: z.coerce
    .number<string | number>(key("progressInvalid"))
    .int(key("progressInvalid"))
    .min(0, key("progressInvalid"))
    .max(100, key("progressInvalid")),
  note: optionalText(500, "noteTooLong"),
});

export type ProgressFormValues = z.input<typeof progressSchema>;
