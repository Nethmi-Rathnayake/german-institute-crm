"use client";

import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { FormFooter } from "@/components/ui/form-footer";
import { Input, Textarea } from "@/components/ui/input";
import { useSave } from "@/components/ui/use-save";
import { useVisit } from "@/components/ui/use-visit";
import { PAYMENT_CURRENCY } from "@/lib/domain";
import { submitPayment, type PaymentMessageKey } from "@/lib/payments/actions";
import {
  paymentSchema,
  slipFile,
  SLIP_TYPES,
  type PaymentErrorKey,
} from "@/lib/validation/payment";

type PaymentFormProps = {
  /** The rejected payment that this slip corrects. */
  replaces?: { id: string; amount: number };
};

export function PaymentForm(props: PaymentFormProps) {
  return <Fields key={useVisit()} {...props} />;
}

type Errors = Partial<Record<"slip" | "amount" | "reference" | "note", PaymentErrorKey>>;

function Fields({ replaces }: PaymentFormProps) {
  const t = useTranslations("Payments");
  const { save, error, isLeaving, clearError } = useSave<PaymentMessageKey>((message) =>
    t(`messages.${message}`),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();
    const form = new FormData(event.currentTarget);
    const file = slipFile.safeParse(form.get("slip"));
    const fields = paymentSchema.safeParse({
      amount: form.get("amount"),
      reference: form.get("reference"),
      note: form.get("note"),
      replaces: replaces?.id ?? "",
    });
    const found: Errors = {};
    if (!file.success) found.slip = file.error.issues[0].message as PaymentErrorKey;
    if (!fields.success) {
      for (const issue of fields.error.issues) {
        const name = issue.path[0] as keyof Errors;
        found[name] ??= issue.message as PaymentErrorKey;
      }
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    form.set("replaces", replaces?.id ?? "");
    setIsSending(true);
    await save(() => submitPayment(form), () => "/student/payments");
    setIsSending(false);
  }

  const message = (name: keyof Errors) => errors[name] && t(`errors.${errors[name]}`);

  return (
    <form
      noValidate
      method="post"
      encType="multipart/form-data"
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
    >
      <Card>
        <CardHeader title={t(replaces ? "form.correctionTitle" : "form.title")} />
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField
              label={t("form.slip")}
              hint={t("form.slipHint")}
              error={message("slip")}
              required
            >
              {(control) => (
                <Input
                  type="file"
                  name="slip"
                  icon={Upload}
                  accept={Object.keys(SLIP_TYPES).join(",")}
                  className="py-2 file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-primary"
                  {...control}
                />
              )}
            </FormField>
          </div>
          <FormField
            label={t("form.amount", { currency: PAYMENT_CURRENCY })}
            hint={t("form.amountHint")}
            error={message("amount")}
            required
          >
            {(control) => (
              <Input
                name="amount"
                inputMode="decimal"
                autoComplete="off"
                defaultValue={replaces ? String(replaces.amount) : ""}
                {...control}
              />
            )}
          </FormField>
          <FormField
            label={t("form.reference")}
            hint={t("form.referenceHint")}
            error={message("reference")}
            required
          >
            {(control) => (
              <Input name="reference" maxLength={50} autoComplete="off" {...control} />
            )}
          </FormField>
          <div className="sm:col-span-2">
            <FormField label={t("form.note")} hint={t("form.noteHint")} error={message("note")}>
              {(control) => <Textarea name="note" maxLength={500} {...control} />}
            </FormField>
          </div>
        </CardContent>
      </Card>
      <FormFooter
        error={error}
        isBusy={isSending || isLeaving}
        cancelHref="/student/payments"
        submitLabel={t("form.submit")}
      />
    </form>
  );
}
