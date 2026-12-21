import type { MyProfile } from "@/lib/students/types";

/** The personal details a student can fill in themselves. Name and email always exist. */
export const PROFILE_FIELDS = [
  "phone",
  "dateOfBirth",
  "gender",
  "address",
  "emergencyContactName",
  "emergencyContactPhone",
] as const satisfies readonly (keyof MyProfile)[];

export function getProfileCompletion(profile: MyProfile) {
  const missing = PROFILE_FIELDS.filter((field) => !profile[field]);
  return {
    done: PROFILE_FIELDS.length - missing.length + 2,
    total: PROFILE_FIELDS.length + 2,
    missing,
  };
}
