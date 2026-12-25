import type { DocumentCategory } from "@/lib/validation/document";

/** A student's own document, as `get_my_documents` returns it. */
export type MyDocument = {
  id: string;
  category: DocumentCategory;
  /** What it is, when the category alone does not say. */
  title: string | null;
  fileName: string;
  fileType: string | null;
  fileSize: number | null;
  /** Object name in the private bucket. Only for signed links on the server. */
  filePath: string;
  uploadedAt: string;
};
