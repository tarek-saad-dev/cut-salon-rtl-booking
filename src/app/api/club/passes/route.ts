import { NextRequest, NextResponse } from "next/server";
import { casherMemberRequest, clubCookieNames } from "@/lib/club/serverCasher";
import { cutPassClubEnabled, passesResponse } from "@/lib/club/passesContract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex" };
const none = { ok: true, enabled: false, canRequest: false, offers: [], mine: [] };

/**
 * CUT PASS in CUT CLUB for the signed-in member: the cards on offer and their own cards. A guest, or the
 * switch off, gets an empty answer without a call to the cashier. Always 200, so CUT CLUB never shows an error.
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get(clubCookieNames.session)?.value;
  if (!cutPassClubEnabled() || !token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return NextResponse.json(none, { headers });
  try {
    const parsed = passesResponse.safeParse(await casherMemberRequest("/passes", { sessionToken: token }));
    return NextResponse.json(parsed.success ? parsed.data : none, { headers });
  } catch {
    return NextResponse.json(none, { headers });
  }
}
