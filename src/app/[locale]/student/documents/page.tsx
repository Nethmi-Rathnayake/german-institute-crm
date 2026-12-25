import { getTranslations } from "next-intl/server";
import { DocumentUploadForm } from "@/components/documents/document-upload-form";
import { MyDocuments } from "@/components/documents/my-documents";
import { LoadError } from "@/components/load-error";
import { getPageMetadata } from "@/components/placeholder-page";
import { PageHeading } from "@/components/ui/page-heading";
import { requireArea } from "@/lib/auth/session";
import { getMyDocuments } from "@/lib/documents/queries";

export const generateMetadata = () => getPageMetadata("student.documents");

export default async function Page() {
  await requireArea("student");
  const [t, documents] = await Promise.all([getTranslations("Documents"), getMyDocuments()]);
  if (!documents) return <LoadError module="Documents" />;

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title={t("title")} description={t("description")} />
      <DocumentUploadForm present={documents.map((document) => document.category)} />
      <MyDocuments documents={documents} />
    </div>
  );
}
