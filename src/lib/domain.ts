/** There are exactly two kinds of account. The database allows at most two admins. */
export const USER_ROLES = ["admin", "student"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * The only role public registration may create. Assign it on the server and
 * never read a role from registration input.
 */
export const PUBLIC_REGISTRATION_ROLE = "student" satisfies UserRole;

/** Inactive students cannot use the student area. */
export const STUDENT_STATUSES = ["active", "inactive"] as const;
export type StudentStatus = (typeof STUDENT_STATUSES)[number];

export const GENDERS = ["female", "male", "other"] as const;
export type Gender = (typeof GENDERS)[number];

export const PAYMENT_STATUSES = ["pending", "confirmed", "rejected"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Students see published announcements only. */
export const ANNOUNCEMENT_STATUSES = ["draft", "published"] as const;
export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];

/** Amounts are recorded in this currency. */
export const PAYMENT_CURRENCY = "LKR";

// The German levels (A1 to C2) are stored in the database table `levels`, and are
// not listed here.
