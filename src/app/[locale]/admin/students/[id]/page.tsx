import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LoadError } from "@/components/load-error";
import { StudentPayments } from "@/components/payments/payment-list";
import { StudentProfile } from "@/components/students/student-profile";
import { Skeleton } from "@/components/ui/loading-state";
import { requireArea } from "@/lib/auth/session";
import { getStudent } from "@/lib/students/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Students");
  return { title: t("profile.title") };
}

export default async function Page({ params }: PageProps<"/[locale]/admin/students/[id]">) {
  await requireArea("admin");
  const student = await getStudent((await params).id);
  if (student === undefined) return <LoadError module="Students" />;
  if (!student) notFound();

  return (
    <StudentProfile
      student={student}
      payments={
        <Suspense fallback={<Skeleton className="h-40" />}>
          <StudentPayments studentId={student.id} />
        </Suspense>
      }
    />
  );
}
