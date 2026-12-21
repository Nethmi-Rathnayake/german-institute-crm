import { GraduationCap, Headset, TrendingUp, UserPlus, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { RegisterForm } from "@/components/auth/register-form";
import { TextLink } from "@/components/auth/text-link";
import { getPageMetadata } from "@/components/placeholder-page";
import { Skeleton } from "@/components/ui/loading-state";
import { getLevels } from "@/lib/students/queries";

export const generateMetadata = () => getPageMetadata("auth.register");

export default function RegisterPage() {
  const t = useTranslations("Auth.register");
  const tFeatures = useTranslations("Home.features");

  return (
    <AuthPage
      panelTitle={t("panelTitle")}
      panelDescription={t("panelDescription")}
      features={[
        { icon: GraduationCap, label: tFeatures("levels.title") },
        { icon: TrendingUp, label: tFeatures("progress.title") },
        { icon: Users, label: tFeatures("flexible.title") },
        { icon: Headset, label: tFeatures("support.title") },
      ]}
      wide
      icon={UserPlus}
      heading={t("heading")}
      description={t("description")}
      footer={
        <p>
          {t("hasAccount")} <TextLink href="/login">{t("loginLink")}</TextLink>
        </p>
      }
    >
      <Suspense fallback={<Skeleton className="h-96" />}>
        <FormWithLevels />
      </Suspense>
    </AuthPage>
  );
}

/** The levels come from the database, so that admins and students share them. */
async function FormWithLevels() {
  return <RegisterForm levels={await getLevels()} />;
}
