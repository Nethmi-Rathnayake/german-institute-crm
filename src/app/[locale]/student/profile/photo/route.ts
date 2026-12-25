import { NextResponse } from "next/server";
import { getUserForArea } from "@/lib/auth/session";
import { getFileLink } from "@/lib/documents/storage";
import { getMyProfile } from "@/lib/portal/queries";

/**
 * Sends a student on to a short-lived link to their own photo. The path comes from
 * their own record, and storage checks the folder again.
 */
export async function GET() {
  if (!(await getUserForArea("student"))) return new NextResponse(null, { status: 403 });
  const profile = await getMyProfile();
  if (!profile) return new NextResponse(null, { status: 503 });
  if (!profile.photoPath) return new NextResponse(null, { status: 404 });

  const link = await getFileLink(profile.photoPath);
  if (!link) return new NextResponse(null, { status: 503 });
  return NextResponse.redirect(link, { status: 303, headers: { "Cache-Control": "no-store" } });
}
