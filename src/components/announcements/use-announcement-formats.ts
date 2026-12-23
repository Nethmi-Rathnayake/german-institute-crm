import { useFormatter } from "next-intl";
import { INSTITUTE_TIME_ZONE } from "@/config/institute";

/**
 * The announcement date is a calendar day ("2026-12-31") and is shown as it is
 * stored. Times are shown in the institute's time zone.
 */
export function useAnnouncementFormats() {
  const format = useFormatter();
  return {
    day: (value: string) =>
      format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" }),
    time: (value: string) =>
      format.dateTime(new Date(value), {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: INSTITUTE_TIME_ZONE,
      }),
    date: (value: string) =>
      format.dateTime(new Date(value), { dateStyle: "medium", timeZone: INSTITUTE_TIME_ZONE }),
  };
}
