/** Decides where a day or month begins in reports, and how times are shown. */
export const INSTITUTE_TIME_ZONE = "Asia/Colombo";

/** The day at the institute, as "2026-12-31". */
export const toInstituteDate = (time: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: INSTITUTE_TIME_ZONE }).format(time);

export const getToday = () => toInstituteDate(new Date());
