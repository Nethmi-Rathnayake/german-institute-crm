import type { Gender, StudentStatus } from "@/lib/domain";

/** A German level, as `list_levels` returns it. */
export type Level = {
  id: string;
  code: string;
  name: string;
  description: string | null;
};

/** As the database functions return it. Dates are "2026-12-31". */
export type StudentRecord = {
  id: string;
  studentNumber: string;
  status: StudentStatus;
  fullName: string;
  email: string;
  phone: string | null;
  registeredAt: string;
  lastLoginAt: string | null;
  emailVerified: boolean;
  dateOfBirth: string | null;
  gender: Gender | null;
  address: string | null;
  enrollmentDate: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  /** Internal. Never show these to students. */
  notes: string | null;
  updatedAt: string;
  /** The current German level. Set at registration and changed by admins. */
  level: Level | null;
  /** Percent of the current level, 0 to 100. Set by admins only. */
  progress: number;
  progressNote: string | null;
  progressUpdatedAt: string | null;
  /** Name of the admin who last changed the level or progress. */
  progressUpdatedBy: string | null;
};

export type StudentListItem = Omit<StudentRecord, "notes">;

export type StudentList = {
  items: StudentListItem[];
  /** Students that match the filters, on all pages. */
  matches: number;
  page: number;
  // Regardless of the filters.
  total: number;
  active: number;
  inactive: number;
};

/** Details that only the student fills in, and `get_my_profile` returns. */
export type ProfileExtras = {
  nameWithInitials: string | null;
  nationality: string | null;
  whatsapp: string | null;
  city: string | null;
  district: string | null;
  postalCode: string | null;
  country: string | null;
  emergencyContactRelationship: string | null;
  highestQualification: string | null;
  institutionName: string | null;
  olYear: number | null;
  olResults: string | null;
  alYear: number | null;
  alStream: string | null;
  alResults: string | null;
  degreeDetails: string | null;
  workExperience: string | null;
  /** Object name in the private bucket. Null without a photo. */
  photoPath: string | null;
};

/** What `get_my_profile` returns to the student themselves. */
export type MyProfile = Omit<StudentRecord, "notes" | "lastLoginAt" | "updatedAt"> & ProfileExtras;

export type AdminOverview = {
  students: { total: number; active: number; inactive: number; withoutLevel: number };
  payments: { pending: number; confirmed: number; rejected: number };
  levels: { code: string; name: string; students: number }[];
};
