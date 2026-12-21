import { CreditCard, GraduationCap, LogIn, TrendingUp, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { AuthStatus } from "@/components/auth/auth-status";
import { LoginForm } from "@/components/auth/login-form";
import { TextLink } from "@/components/auth/text-link";
import { getPageMetadata } from "@/components/placeholder-page";

export const generateMetadata = () => getPageMetadata("auth.login");

export default function LoginPage() {
  const t = useTranslations("Auth.login");

  return (
    <AuthPage
      panelTitle={t("panelTitle")}
      panelDescription={t("panelDescription")}
      features={[
        { icon: User, label: t("features.profile") },
        { icon: GraduationCap, label: t("features.level") },
        { icon: TrendingUp, label: t("features.progress") },
        { icon: CreditCard, label: t("features.payments") },
      ]}
      icon={LogIn}
      heading={t("heading")}
      description={t("description")}
      footer={
        <p>
          {t("noAccount")} <TextLink href="/register">{t("registerLink")}</TextLink>
        </p>
      }
    >
      <Suspense>
        <AuthStatus />
      </Suspense>
      <LoginForm />
    </AuthPage>
  );
}
