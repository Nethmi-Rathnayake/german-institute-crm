import { NextResponse, type NextRequest } from "next/server";
import { getUserForArea } from "@/lib/auth/session";
import { getMyDocuments } from "@/lib/documents/queries";
import { getFileLink } from "@/lib/documents/storage";

/**
 * Sends a student on to a short-lived link to one of their own documents, to view it
 * or, with ?download=1, to save it. The id is looked up among the student's own
 * documents, and storage checks the folder again.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/[locale]/student/documents/[id]/file">,
) {
  if (!(await getUserForArea("student"))) return new NextResponse(null, { status: 403 });
  const [{ id }, documents] = await Promise.all([params, getMyDocuments()]);
  if (!documents) return new NextResponse(null, { status: 503 });
  const document = documents.find((candidate) => candidate.id === id);
  if (!document) return new NextResponse(null, { status: 404 });

  const download = request.nextUrl.searchParams.get("download") === "1";
  const link = await getFileLink(document.filePath, download ? document.fileName : undefined);
  if (!link) return new NextResponse(null, { status: 503 });
  return NextResponse.redirect(link, { status: 303, headers: { "Cache-Control": "no-store" } });
}
