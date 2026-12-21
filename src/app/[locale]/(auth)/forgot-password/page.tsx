import { KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { AuthStatus } from "@/components/auth/auth-status";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { TextLink } from "@/components/auth/text-link";
import { getPageMetadata } from "@/components/placeholder-page";

export const generateMetadata = () => getPageMetadata("auth.forgotPassword");

export default function ForgotPasswordPage() {
  const t = useTranslations("Auth.forgotPassword");

  return (
    <AuthPage
      panelTitle={t("panelTitle")}
      panelDescription={t("panelDescription")}
      icon={KeyRound}
      heading={t("heading")}
      description={t("description")}
      footer={<TextLink href="/login">{t("backToLogin")}</TextLink>}
    >
      <Suspense>
        <AuthStatus />
      </Suspense>
      <ForgotPasswordForm />
    </AuthPage>
  );
}
