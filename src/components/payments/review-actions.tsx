"use client";

import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { useAction } from "@/components/ui/use-action";
import { useRouter } from "@/i18n/navigation";
import type { PaymentStatus } from "@/lib/domain";
import {
  confirmPayment,
  rejectPayment,
  type PaymentMessageKey,
} from "@/lib/payments/actions";

/**
 * Confirm or reject. A decision can be changed later; every change is kept in the
 * history with the admin and the time.
 */
export function ReviewActions({ id, status }: { id: string; status: PaymentStatus }) {
  const t = useTranslations("Payments");
  const router = useRouter();
  const [dialog, setDialog] = useState<"confirm" | "reject" | null>(null);
  const [reason, setReason] = useState("");
  const { run, isPending, error, clearError } = useAction<PaymentMessageKey>((message) =>
    t(`messages.${message}`),
  );

  // Next.js keeps visited pages alive, so close when leaving.
  useLayoutEffect(() => () => setDialog(null), []);

  const open = (next: typeof dialog) => {
    clearError();
    setReason("");
    setDialog(next);
  };
  const done = {
    inPlace: true,
    onSuccess: () => {
      setDialog(null);
      router.refresh();
    },
  };
  const tooLong = reason.trim().length > 500;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {status !== "confirmed" && (
          <Button onClick={() => open("confirm")}>
            <Check aria-hidden className="size-4" />
            {t(status === "pending" ? "actions.confirm" : "actions.confirmInstead")}
          </Button>
        )}
        {status !== "rejected" && (
          <Button variant="danger" onClick={() => open("reject")}>
            <X aria-hidden className="size-4" />
            {t(status === "pending" ? "actions.reject" : "actions.rejectInstead")}
          </Button>
        )}
      </div>

      {dialog === "confirm" && (
        <Dialog
          title={t("confirmDialog.title")}
          busy={isPending}
          onClose={() => setDialog(null)}
          actions={
            <>
              <Button variant="secondary" disabled={isPending} onClick={() => setDialog(null)}>
                {t("actions.cancel")}
              </Button>
              <Button loading={isPending} onClick={() => run(() => confirmPayment(id), done)}>
                {t("actions.confirm")}
              </Button>
            </>
          }
        >
          <p>{t("confirmDialog.description")}</p>
          <div role="status" className="empty:hidden">
            {error && <Notice tone="error">{error}</Notice>}
          </div>
        </Dialog>
      )}

      {dialog === "reject" && (
        <Dialog
          title={t("rejectDialog.title")}
          busy={isPending}
          onClose={() => setDialog(null)}
          actions={
            <>
              <Button variant="secondary" disabled={isPending} onClick={() => setDialog(null)}>
                {t("actions.cancel")}
              </Button>
              <Button
                variant="danger"
                loading={isPending}
                disabled={!reason.trim() || tooLong}
                onClick={() => run(() => rejectPayment(id, reason), done)}
              >
                {t("actions.reject")}
              </Button>
            </>
          }
        >
          <p>{t("rejectDialog.description")}</p>
          <FormField
            label={t("rejectDialog.reason")}
            hint={t("rejectDialog.reasonHint")}
            error={tooLong ? t("errors.reasonTooLong") : undefined}
            required
          >
            {(control) => (
              <Textarea
                value={reason}
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
                {...control}
              />
            )}
          </FormField>
          <div role="status" className="empty:hidden">
            {error && <Notice tone="error">{error}</Notice>}
          </div>
        </Dialog>
      )}
    </>
  );
}
