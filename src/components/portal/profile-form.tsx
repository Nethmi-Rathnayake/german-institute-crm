"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { useStudentFieldError } from "@/components/students/use-student-field-error";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { FormFooter } from "@/components/ui/form-footer";
import { Input, Select } from "@/components/ui/input";
import { useSave } from "@/components/ui/use-save";
import { useVisit } from "@/components/ui/use-visit";
import { GENDERS } from "@/lib/domain";
import { saveMyProfile, type PortalMessageKey } from "@/lib/portal/actions";
import { profileSchema, type ProfileFormValues } from "@/lib/validation/student";

type ProfileFormProps = {
  initialValues: ProfileFormValues;
  /** Shown, but only admins can change them. */
  fixed: { email: string; studentNumber: string };
};

export function ProfileForm(props: ProfileFormProps) {
  return <Fields key={useVisit()} {...props} />;
}

function Fields({ initialValues, fixed }: ProfileFormProps) {
  const t = useTranslations("Portal");
  const tStudents = useTranslations("Students");
  const fieldError = useStudentFieldError();
  const { save, error, isLeaving, clearError } = useSave<PortalMessageKey>((message) =>
    t(`messages.${message}`),
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(profileSchema), defaultValues: initialValues });

  return (
    <form
      noValidate
      method="post"
      onSubmit={handleSubmit(
        (values) => save(() => saveMyProfile(values), () => "/student/profile"),
        clearError,
      )}
      className="flex flex-col gap-4"
    >
      <Card>
        <CardHeader title={t("profile.personal")} />
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <FormField
            label={tStudents("fields.fullName")}
            error={fieldError(errors.fullName)}
            required
          >
            {(control) => <Input autoComplete="name" {...control} {...register("fullName")} />}
          </FormField>
          <FormField label={tStudents("fields.email")} hint={t("profile.emailFixed")}>
            {(control) => <Input type="email" value={fixed.email} disabled {...control} />}
          </FormField>
          <FormField
            label={tStudents("fields.phone")}
            hint={tStudents("form.phoneHint")}
            error={fieldError(errors.phone)}
          >
            {(control) => (
              <Input type="tel" autoComplete="tel" {...control} {...register("phone")} />
            )}
          </FormField>
          <FormField
            label={tStudents("fields.dateOfBirth")}
            error={fieldError(errors.dateOfBirth)}
          >
            {(control) => <Input type="date" {...control} {...register("dateOfBirth")} />}
          </FormField>
          <FormField label={tStudents("fields.gender")} error={fieldError(errors.gender)}>
            {(control) => (
              <Select {...control} {...register("gender")}>
                <option value="">{tStudents("form.notSpecified")}</option>
                {GENDERS.map((gender) => (
                  <option key={gender} value={gender}>
                    {tStudents(`gender.${gender}`)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField label={tStudents("fields.address")} error={fieldError(errors.address)}>
            {(control) => (
              <Input autoComplete="street-address" {...control} {...register("address")} />
            )}
          </FormField>
          <FormField
            label={tStudents("fields.emergencyContactName")}
            error={fieldError(errors.emergencyContactName)}
          >
            {(control) => (
              <Input autoComplete="off" {...control} {...register("emergencyContactName")} />
            )}
          </FormField>
          <FormField
            label={tStudents("fields.emergencyContactPhone")}
            hint={tStudents("form.phoneHint")}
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
          <FormField label={tStudents("fields.studentNumber")} hint={t("profile.adminFields")}>
            {(control) => <Input value={fixed.studentNumber} disabled {...control} />}
          </FormField>
        </CardContent>
      </Card>
      <FormFooter
        error={error}
        isBusy={isSubmitting || isLeaving}
        cancelHref="/student/profile"
        submitLabel={t("profile.save")}
      />
    </form>
  );
}
