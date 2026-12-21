"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { FormFooter } from "@/components/ui/form-footer";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useSave } from "@/components/ui/use-save";
import { useVisit } from "@/components/ui/use-visit";
import { saveStudentProgress, type StudentMessageKey } from "@/lib/students/actions";
import type { Level } from "@/lib/students/types";
import { progressSchema, type ProgressFormValues } from "@/lib/validation/student";
import { useStudentFieldError } from "../students/use-student-field-error";
import { ProgressBar } from "./progress-bar";
import { useLevelName } from "./use-level-name";

type ProgressFormProps = {
  studentId: string;
  levels: Level[];
  initialValues: ProgressFormValues;
  /** Where Cancel leads. */
  backHref: string;
};

export function ProgressForm(props: ProgressFormProps) {
  return <Fields key={useVisit()} {...props} />;
}

function Fields({ studentId, levels, initialValues, backHref }: ProgressFormProps) {
  const t = useTranslations("Progress");
  const tStudents = useTranslations("Students");
  const levelName = useLevelName();
  const fieldError = useStudentFieldError();
  const { save, error, isLeaving, clearError } = useSave<StudentMessageKey>((message) =>
    tStudents(`messages.${message}`),
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(progressSchema), defaultValues: initialValues });
  const progress = Number(useWatch({ control, name: "progress" }));

  return (
    <form
      noValidate
      method="post"
      onSubmit={handleSubmit(
        (values) =>
          save(() => saveStudentProgress(studentId, values), (id) => `/admin/students/${id}`),
        clearError,
      )}
      className="flex flex-col gap-4"
    >
      <Card>
        <CardHeader title={t("formTitle")} />
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <FormField label={t("fields.level")} error={fieldError(errors.levelId)} required>
            {(control) => (
              <Select {...control} {...register("levelId")}>
                <option value="">{t("fields.chooseLevel")}</option>
                {levels.map((level) => (
                  <option key={level.id} value={level.id}>
                    {level.code} – {levelName(level)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField
            label={t("fields.progress")}
            hint={t("fields.progressHint")}
            error={fieldError(errors.progress)}
            required
          >
            {(control) => (
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                step={1}
                {...control}
                {...register("progress")}
              />
            )}
          </FormField>
          <div className="sm:col-span-2" aria-hidden>
            <ProgressBar
              value={Number.isFinite(progress) ? progress : 0}
              label={t("fields.progress")}
            />
          </div>
          <div className="sm:col-span-2">
            <FormField
              label={t("fields.note")}
              hint={t("fields.noteHint")}
              error={fieldError(errors.note)}
            >
              {(control) => <Textarea maxLength={500} {...control} {...register("note")} />}
            </FormField>
          </div>
        </CardContent>
      </Card>
      <FormFooter
        error={error}
        isBusy={isSubmitting || isLeaving}
        cancelHref={backHref}
        submitLabel={t("save")}
      />
    </form>
  );
}
