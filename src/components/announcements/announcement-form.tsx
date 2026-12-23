"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormatter, useTranslations } from "next-intl";
import { useState, type BaseSyntheticEvent } from "react";
import { useForm } from "react-hook-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { useSave } from "@/components/ui/use-save";
import { useVisit } from "@/components/ui/use-visit";
import { saveAnnouncement, type AnnouncementMessageKey } from "@/lib/announcements/actions";
import { ANNOUNCEMENTS_PATH } from "@/lib/announcements/filters";
import { ANNOUNCEMENT_STATUSES, type AnnouncementStatus } from "@/lib/domain";
import {
  announcementSchema,
  CONTENT_MAX,
  TITLE_MAX,
  type AnnouncementErrorKey,
  type AnnouncementFormValues,
} from "@/lib/validation/announcement";

/**
 * The status of the button that submitted the form; Enter in a field counts as the
 * first button. Without one, the announcement keeps its status.
 */
function submittedStatus(
  event: BaseSyntheticEvent | undefined,
  current: AnnouncementStatus | null,
): AnnouncementStatus {
  const submitter = (event?.nativeEvent as SubmitEvent | undefined)?.submitter;
  const value = submitter instanceof HTMLButtonElement ? submitter.value : "";
  return ANNOUNCEMENT_STATUSES.find((status) => status === value) ?? current ?? "draft";
}

type AnnouncementFormProps = {
  /** Null for a new announcement. */
  id: string | null;
  /** Null for a new announcement. */
  status: AnnouncementStatus | null;
  initialValues: AnnouncementFormValues;
};

export function AnnouncementForm(props: AnnouncementFormProps) {
  return <Fields key={useVisit()} {...props} />;
}

/**
 * Title, text and date. A new announcement or a draft is saved as a draft or published;
 * a published one stays published, and is unpublished with the actions beside it.
 */
function Fields({ id, status, initialValues }: AnnouncementFormProps) {
  const t = useTranslations("Announcements");
  const format = useFormatter();
  const { save, error, isLeaving, clearError } = useSave<AnnouncementMessageKey>((message) =>
    t(`messages.${message}`),
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(announcementSchema), defaultValues: initialValues });
  const [busyWith, setBusyWith] = useState<AnnouncementStatus | null>(null);
  const isBusy = isSubmitting || isLeaving;

  const fieldError = (problem?: { message?: string }) => {
    const key = problem?.message as AnnouncementErrorKey | undefined;
    return key && t.has(`errors.${key}`) ? t(`errors.${key}`) : undefined;
  };

  return (
    <form
      noValidate
      method="post"
      onSubmit={handleSubmit(async (values, event) => {
        const next = submittedStatus(event, status);
        setBusyWith(next);
        await save(() => saveAnnouncement(id, values, next), () => ANNOUNCEMENTS_PATH);
      }, clearError)}
      className="flex flex-col gap-4"
    >
      <Card>
        <CardHeader title={t("formTitle")} />
        <CardContent className="flex flex-col gap-5">
          <Notice tone="info">{status === "published" ? t("visibleNote") : t("draftNote")}</Notice>
          <FormField
            label={t("fields.title")}
            hint={t("fields.titleHint", { max: format.number(TITLE_MAX) })}
            error={fieldError(errors.title)}
            required
          >
            {(control) => (
              <Input maxLength={TITLE_MAX} autoComplete="off" {...control} {...register("title")} />
            )}
          </FormField>
          <FormField
            label={t("fields.content")}
            hint={t("fields.contentHint", { max: format.number(CONTENT_MAX) })}
            error={fieldError(errors.content)}
            required
          >
            {(control) => (
              <Textarea
                maxLength={CONTENT_MAX}
                className="min-h-56"
                {...control}
                {...register("content")}
              />
            )}
          </FormField>
          <div className="sm:max-w-xs">
            <FormField
              label={t("fields.date")}
              hint={t("fields.dateHint")}
              error={fieldError(errors.announcementDate)}
              required
            >
              {(control) => <Input type="date" {...control} {...register("announcementDate")} />}
            </FormField>
          </div>
        </CardContent>
      </Card>

      <div role="status" className="empty:hidden">
        {error && <Notice tone="error">{error}</Notice>}
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <ButtonLink href={ANNOUNCEMENTS_PATH} variant="secondary">
          {t("actions.cancel")}
        </ButtonLink>
        {status === "published" ? (
          <Button type="submit" name="status" value="published" loading={isBusy}>
            {t("actions.saveChanges")}
          </Button>
        ) : (
          <>
            <Button
              type="submit"
              name="status"
              value="draft"
              variant="secondary"
              loading={isBusy && busyWith === "draft"}
              disabled={isBusy}
            >
              {t("actions.saveDraft")}
            </Button>
            <Button
              type="submit"
              name="status"
              value="published"
              loading={isBusy && busyWith === "published"}
              disabled={isBusy}
            >
              {t("actions.publish")}
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
