import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/load-error";
import { StudentForm } from "@/components/students/student-form";
import { PageHeading } from "@/components/ui/page-heading";
import { requireArea } from "@/lib/auth/session";
import { getStudent } from "@/lib/students/queries";
import type { StudentFormValues } from "@/lib/validation/student";
import { capitalizeName } from "@/lib/names";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Students");
  return { title: t("actions.edit") };
}

export default async function Page({
  params,
}: PageProps<"/[locale]/admin/students/[id]/edit">) {
  await requireArea("admin");
  const [t, { id }] = await Promise.all([getTranslations("Students"), params]);
  const student = await getStudent(id);
  if (student === undefined) return <LoadError module="Students" />;
  if (!student) notFound();

  const initialValues: StudentFormValues = {
    fullName: capitalizeName(student.fullName),
    phone: student.phone ?? "",
    dateOfBirth: student.dateOfBirth ?? "",
    gender: student.gender ?? "",
    address: student.address ?? "",
    enrollmentDate: student.enrollmentDate ?? "",
    status: student.status,
    emergencyContactName: student.emergencyContactName ?? "",
    emergencyContactPhone: student.emergencyContactPhone ?? "",
    notes: student.notes ?? "",
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeading title={t("actions.edit")} description={capitalizeName(student.fullName)} />
      <StudentForm
        // Starts again from the new values when the student has changed.
        key={JSON.stringify(initialValues)}
        initialValues={initialValues}
        student={{ id, studentNumber: student.studentNumber, email: student.email }}
      />
    </div>
  );
}
