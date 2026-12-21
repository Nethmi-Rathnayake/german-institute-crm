"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { FormFooter } from "@/components/ui/form-footer";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useSave } from "@/components/ui/use-save";
import { useVisit } from "@/components/ui/use-visit";
import { GENDERS, STUDENT_STATUSES } from "@/lib/domain";
import { updateStudent, type StudentMessageKey } from "@/lib/students/actions";
import { studentSchema, type StudentFormValues } from "@/lib/validation/student";
import { useStudentFieldError } from "./use-student-field-error";

type StudentFormProps = {
  initialValues: StudentFormValues;
  student: { id: string; studentNumber: string; email: string };
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardContent className="grid gap-5 sm:grid-cols-2">{children}</CardContent>
    </Card>
  );
}

/** For admins. Level and progress have their own form. */
export function StudentForm(props: StudentFormProps) {
  return <Fields key={useVisit()} {...props} />;
}

function Fields({ initialValues, student }: StudentFormProps) {
  const t = useTranslations("Students");
  const fieldError = useStudentFieldError();
  const { save, error, isLeaving, clearError } = useSave<StudentMessageKey>((message) =>
    t(`messages.${message}`),
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(studentSchema), defaultValues: initialValues });

  return (
    <form
      noValidate
      // Keeps personal data out of the URL if sent before JavaScript has loaded.
      method="post"
      onSubmit={handleSubmit(
        (values) => save(() => updateStudent(student.id, values), (id) => `/admin/students/${id}`),
        clearError,
      )}
      className="flex flex-col gap-4"
    >
      <Section title={t("form.personal")}>
        <FormField label={t("fields.fullName")} error={fieldError(errors.fullName)} required>
          {(control) => <Input autoComplete="off" {...control} {...register("fullName")} />}
        </FormField>
        <FormField label={t("fields.email")} hint={t("form.emailFixed")}>
          {(control) => <Input type="email" value={student.email} disabled {...control} />}
        </FormField>
        <FormField
          label={t("fields.phone")}
          hint={t("form.phoneHint")}
          error={fieldError(errors.phone)}
        >
          {(control) => (
            <Input type="tel" autoComplete="off" {...control} {...register("phone")} />
          )}
        </FormField>
        <FormField label={t("fields.dateOfBirth")} error={fieldError(errors.dateOfBirth)}>
          {(control) => <Input type="date" {...control} {...register("dateOfBirth")} />}
        </FormField>
        <FormField label={t("fields.gender")} error={fieldError(errors.gender)}>
          {(control) => (
            <Select {...control} {...register("gender")}>
              <option value="">{t("form.notSpecified")}</option>
              {GENDERS.map((gender) => (
                <option key={gender} value={gender}>
                  {t(`gender.${gender}`)}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField label={t("fields.address")} error={fieldError(errors.address)}>
          {(control) => <Input autoComplete="off" {...control} {...register("address")} />}
        </FormField>
        <FormField
          label={t("fields.emergencyContactName")}
          error={fieldError(errors.emergencyContactName)}
        >
          {(control) => (
            <Input autoComplete="off" {...control} {...register("emergencyContactName")} />
          )}
        </FormField>
        <FormField
          label={t("fields.emergencyContactPhone")}
          hint={t("form.phoneHint")}
          error={fieldError(errors.emergencyContactPhone)}
        >
          {(control) => (
            <Input
              type="tel"
              autoComplete="off"
              {...control}
              {...register("emergencyContactPhone")}
            />
          )}
        </FormField>
      </Section>

      <Section title={t("profile.account")}>
        <FormField label={t("fields.studentNumber")}>
          {(control) => <Input value={student.studentNumber} disabled {...control} />}
        </FormField>
        <FormField
          label={t("fields.status")}
          hint={t("form.statusHint")}
          error={fieldError(errors.status)}
          required
        >
          {(control) => (
            <Select {...control} {...register("status")}>
              {STUDENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(`status.${status}`)}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField
          label={t("fields.enrollmentDate")}
          error={fieldError(errors.enrollmentDate)}
        >
          {(control) => <Input type="date" {...control} {...register("enrollmentDate")} />}
        </FormField>
        <div className="sm:col-span-2">
          <FormField
            label={t("fields.notes")}
            hint={t("form.notesHint")}
            error={fieldError(errors.notes)}
          >
            {(control) => <Textarea {...control} {...register("notes")} />}
          </FormField>
        </div>
      </Section>

      <FormFooter
        error={error}
        isBusy={isSubmitting || isLeaving}
        cancelHref={`/admin/students/${student.id}`}
        submitLabel={t("form.save")}
      />
    </form>
  );
}
