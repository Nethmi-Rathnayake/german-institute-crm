import { useFormatter } from "next-intl";
import { INSTITUTE_TIME_ZONE } from "@/config/institute";

/** Amounts in their currency, times in the institute's time zone. */
export function usePaymentFormats() {
  const format = useFormatter();
  return {
    amount: (value: number, currency: string) =>
      format.number(value, { style: "currency", currency }),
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
