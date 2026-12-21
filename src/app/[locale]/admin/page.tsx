import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { requireArea } from "@/lib/auth/session";

/** For people who type only /admin. */
export default async function Page() {
  await requireArea("admin");
  redirect({ href: "/admin/dashboard", locale: await getLocale() });
}
