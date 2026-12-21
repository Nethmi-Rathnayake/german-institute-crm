import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { ProtectedArea } from "@/components/auth/protected-area";
import { studentNavigation } from "@/config/navigation";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Every page below must also call requireArea("student"): see its comment.
export default function StudentLayout({ children }: LayoutProps<"/[locale]/student">) {
  const t = useTranslations("Layout");

  return (
    <ProtectedArea area="student" title={t("studentArea")} navigation={studentNavigation}>
      {children}
    </ProtectedArea>
  );
}
