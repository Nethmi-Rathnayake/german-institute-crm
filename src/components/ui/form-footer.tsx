import { useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

type FormFooterProps = {
  error: string | null;
  isBusy: boolean;
  cancelHref: string;
  submitLabel: string;
};

export function FormFooter({ error, isBusy, cancelHref, submitLabel }: FormFooterProps) {
  const t = useTranslations("Common");

  return (
    <>
      <div role="status" className="empty:hidden">
        {error && <Notice tone="error">{error}</Notice>}
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <ButtonLink href={cancelHref} variant="secondary">
          {t("cancel")}
        </ButtonLink>
        <Button type="submit" loading={isBusy}>
          {submitLabel}
        </Button>
      </div>
    </>
  );
}
