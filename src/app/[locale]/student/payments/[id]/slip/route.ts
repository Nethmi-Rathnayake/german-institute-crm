import { NextResponse, type NextRequest } from "next/server";
import { getUserForArea } from "@/lib/auth/session";
import { getMyPayments } from "@/lib/payments/queries";
import { getSlipLink } from "@/lib/payments/slips";

/**
 * Sends a student on to a short-lived link to one of their own slips. The id is
 * looked up among the student's own payments, and storage checks the folder again.
 */
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/[locale]/student/payments/[id]/slip">,
) {
  if (!(await getUserForArea("student"))) {
    return new NextResponse(null, { status: 403 });
  }
  const [{ id }, payments] = await Promise.all([params, getMyPayments()]);
  if (!payments) return new NextResponse(null, { status: 503 });
  const payment = payments.find((candidate) => candidate.id === id);
  if (!payment) return new NextResponse(null, { status: 404 });

  const link = await getSlipLink(payment.slipPath);
  if (!link) return new NextResponse(null, { status: 503 });
  return NextResponse.redirect(link, { status: 303, headers: { "Cache-Control": "no-store" } });
}
