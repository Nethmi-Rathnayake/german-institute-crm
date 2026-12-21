import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LoadError } from "@/components/load-error";
import { ProgressCard } from "@/components/progress/progress-card";
import { ProgressForm } from "@/components/progress/progress-form";
import { PageHeading } from "@/components/ui/page-heading";
import { requireArea } from "@/lib/auth/session";
import { getLevels, getStudent } from "@/lib/students/queries";
import { capitalizeName } from "@/lib/names";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Progress");
  return { title: t("formTitle") };
}

export default async function Page({ params }: PageProps<"/[locale]/admin/progress/[id]">) {
  await requireArea("admin");
  const [t, { id }] = await Promise.all([getTranslations("Progress"), params]);
  const [student, levels] = await Promise.all([getStudent(id), getLevels()]);
  if (student === undefined || !levels) return <LoadError module="Students" />;
  if (!student) notFound();

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <PageHeading
        title={t("formTitle")}
        description={`${capitalizeName(student.fullName)} · ${student.studentNumber}`}
      />
      <ProgressCard student={student} />
      <ProgressForm
        studentId={student.id}
        levels={levels}
        initialValues={{
          levelId: student.level?.id ?? "",
          progress: student.progress,
          note: student.progressNote ?? "",
        }}
        backHref={`/admin/students/${student.id}`}
      />
    </div>
  );
}
