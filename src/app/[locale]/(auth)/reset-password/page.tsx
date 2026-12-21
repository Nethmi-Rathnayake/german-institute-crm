import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { getLocale } from "next-intl/server";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";
import { AreaLoading } from "@/components/auth/protected-area";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { TextLink } from "@/components/auth/text-link";
import { getPageMetadata } from "@/components/placeholder-page";
import { redirect } from "@/i18n/navigation";
import { isRecovering } from "@/lib/auth/recovery";

export const generateMetadata = () => getPageMetadata("auth.resetPassword");

export default function ResetPasswordPage() {
  const t = useTranslations("Auth");

  return (
    <AuthPage
      panelTitle={t("forgotPassword.panelTitle")}
      panelDescription={t("forgotPassword.panelDescription")}
      icon={ShieldCheck}
      heading={t("resetPassword.heading")}
      description={t("resetPassword.description")}
      footer={<TextLink href="/login">{t("forgotPassword.backToLogin")}</TextLink>}
    >
      <Suspense fallback={<AreaLoading />}>
        <CheckedForm />
      </Suspense>
    </AuthPage>
  );
}

/** Only for visitors who arrived through a password reset link. */
async function CheckedForm() {
  if (!(await isRecovering())) {
    redirect({
      href: { pathname: "/forgot-password", query: { status: "resetLinkExpired" } },
      locale: await getLocale(),
    });
  }
  return <ResetPasswordForm />;
}
