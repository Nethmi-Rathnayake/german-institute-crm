import { NextResponse, type NextRequest } from "next/server";
import { getUserForArea } from "@/lib/auth/session";
import { getPayment } from "@/lib/payments/queries";
import { getSlipLink } from "@/lib/payments/slips";

/**
 * Sends an admin on to a short-lived link to the slip in private storage. Storage
 * checks again that the user may read it.
 */
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/[locale]/admin/payments/[id]/slip">,
) {
  if (!(await getUserForArea("admin"))) {
    return new NextResponse(null, { status: 403 });
  }
  const payment = await getPayment((await params).id);
  if (payment === undefined) return new NextResponse(null, { status: 503 });
  if (!payment) return new NextResponse(null, { status: 404 });

  const link = await getSlipLink(payment.slipPath);
  if (!link) return new NextResponse(null, { status: 503 });
  return NextResponse.redirect(link, { status: 303, headers: { "Cache-Control": "no-store" } });
}
