import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { ProtectedArea } from "@/components/auth/protected-area";
import { adminNavigation } from "@/config/navigation";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Every page below must also call requireArea("admin"): see its comment.
export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  const t = useTranslations("Layout");

  return (
    <ProtectedArea area="admin" title={t("adminArea")} navigation={adminNavigation}>
      {children}
    </ProtectedArea>
  );
}
