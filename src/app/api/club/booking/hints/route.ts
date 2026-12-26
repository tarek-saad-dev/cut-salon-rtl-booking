import { NextRequest, NextResponse } from "next/server";
import { casherMemberRequest, clubCookieNames } from "@/lib/club/serverCasher";
import { memberBookingHintsResponse } from "@/lib/booking/memberHints";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex" };
const none = { ok: false, lastVisit: null, expiringVouchers: [] };

/**
 * For the signed-in member only: last paid visit (rebook in one tap) and vouchers
 * ending within 7 days. A guest gets nothing, without a call to the cashier.
 * Always 200, so the booking page never shows an error for a missing hint.
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get(clubCookieNames.session)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return NextResponse.json(none, { headers });
  try {
    const parsed = memberBookingHintsResponse.safeParse(await casherMemberRequest("/booking/hints", { sessionToken: token }));
    return NextResponse.json(parsed.success ? parsed.data : none, { headers });
  } catch {
    return NextResponse.json(none, { headers });
  }
}
