"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { useLevelName } from "@/components/progress/use-level-name";
import { useStudentFieldError } from "@/components/students/use-student-field-error";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { FormFooter } from "@/components/ui/form-footer";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useSave } from "@/components/ui/use-save";
import { useVisit } from "@/components/ui/use-visit";
import { GENDERS } from "@/lib/domain";
import { saveMyProfile, type PortalMessageKey } from "@/lib/portal/actions";
import type { Level } from "@/lib/students/types";
import { profileSchema, type ProfileFormValues } from "@/lib/validation/student";

type ProfileFormProps = {
  initialValues: ProfileFormValues;
  /** Shown, but only admins can change them. */
  fixed: { email: string; studentNumber: string; level: Level | null };
};

export function ProfileForm(props: ProfileFormProps) {
  return <Fields key={useVisit()} {...props} />;
}

type FieldName = keyof ProfileFormValues;

function Fields({ initialValues, fixed }: ProfileFormProps) {
  const t = useTranslations("Portal");
  const tStudents = useTranslations("Students");
  const levelName = useLevelName();
  const fieldError = useStudentFieldError();
  const { save, error, isLeaving, clearError } = useSave<PortalMessageKey>((message) =>
    t(`messages.${message}`),
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(profileSchema), defaultValues: initialValues });

  /** A text input for one field, with its label, hint and error. */
  const text = (
    name: FieldName,
    label: string,
    options: { hint?: string; required?: boolean; wide?: boolean } & ComponentProps<"input"> = {},
  ) => {
    const { hint, required, wide, ...input } = options;
    const field = (
      <FormField label={label} hint={hint} error={fieldError(errors[name])} required={required}>
        {(control) => <Input {...input} {...control} {...register(name)} />}
      </FormField>
    );
    return wide ? <div className="sm:col-span-2">{field}</div> : field;
  };

  const area = (name: FieldName, label: string, hint: string) => (
    <div className="sm:col-span-2">
      <FormField label={label} hint={hint} error={fieldError(errors[name])}>
        {(control) => <Textarea {...control} {...register(name)} />}
      </FormField>
    </div>
  );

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
          {text("fullName", tStudents("fields.fullName"), { autoComplete: "name", required: true })}
          {text("nameWithInitials", t("profile.fields.nameWithInitials"), {
            hint: t("profile.fields.nameWithInitialsHint"),
            autoComplete: "off",
          })}
          {text("dateOfBirth", tStudents("fields.dateOfBirth"), { type: "date" })}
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
          {text("nationality", t("profile.fields.nationality"), { autoComplete: "off" })}
          <FormField label={tStudents("fields.email")} hint={t("profile.emailFixed")}>
            {(control) => <Input type="email" value={fixed.email} disabled {...control} />}
          </FormField>
          {text("phone", tStudents("fields.phone"), {
            hint: tStudents("form.phoneHint"),
            type: "tel",
            autoComplete: "tel",
          })}
          {text("whatsapp", t("profile.fields.whatsapp"), {
            hint: tStudents("form.phoneHint"),
            type: "tel",
            autoComplete: "off",
          })}
          <FormField label={tStudents("fields.studentNumber")} hint={t("profile.adminFields")}>
            {(control) => <Input value={fixed.studentNumber} disabled {...control} />}
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title={t("profile.address")} />
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {text("address", t("profile.fields.permanentAddress"), {
            autoComplete: "street-address",
            wide: true,
          })}
          {text("city", t("profile.fields.city"), { autoComplete: "address-level2" })}
          {text("district", t("profile.fields.district"), { autoComplete: "address-level1" })}
          {text("postalCode", t("profile.fields.postalCode"), { autoComplete: "postal-code" })}
          {text("country", t("profile.fields.country"), { autoComplete: "country-name" })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader title={t("profile.emergency")} />
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {text("emergencyContactName", tStudents("fields.emergencyContactName"), {
            autoComplete: "off",
          })}
          {text("emergencyContactRelationship", t("profile.fields.emergencyContactRelationship"), {
            autoComplete: "off",
          })}
          {text("emergencyContactPhone", tStudents("fields.emergencyContactPhone"), {
            hint: tStudents("form.phoneHint"),
            type: "tel",
            autoComplete: "off",
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader title={t("profile.academic")} />
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {text("highestQualification", t("profile.fields.highestQualification"), {
            hint: t("profile.fields.highestQualificationHint"),
          })}
          {text("institutionName", t("profile.fields.institutionName"))}
          {text("olYear", t("profile.fields.olYear"), { inputMode: "numeric", maxLength: 4 })}
          {text("olResults", t("profile.fields.olResults"), {
            hint: t("profile.fields.olResultsHint"),
          })}
          {text("alYear", t("profile.fields.alYear"), { inputMode: "numeric", maxLength: 4 })}
          {text("alStream", t("profile.fields.alStream"))}
          {text("alResults", t("profile.fields.alResults"), {
            hint: t("profile.fields.alResultsHint"),
            wide: true,
          })}
          {area(
            "degreeDetails",
            t("profile.fields.degreeDetails"),
            t("profile.fields.degreeDetailsHint"),
          )}
          {area(
            "workExperience",
            t("profile.fields.workExperience"),
            t("profile.fields.workExperienceHint"),
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader title={t("profile.german")} />
        <CardContent>
          <FormField label={t("profile.fields.currentLevel")} hint={t("profile.germanFixed")}>
            {(control) => (
              <Input
                value={fixed.level ? levelName(fixed.level) : t("profile.levelNotSet")}
                disabled
                {...control}
              />
            )}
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
