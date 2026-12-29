import { NextRequest, NextResponse } from "next/server";
import { casherMemberRequest, clubCookieNames } from "@/lib/club/serverCasher";
import { lastVisitResponse } from "@/lib/store/storeContract";
import { storeEnabled } from "@/lib/store/serverStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex" };
const none = { ok: false, visit: null };

/**
 * For the signed-in member only: the last visit with the store products the barber used, the tip and
 * the products asked to try («آخر زيارة»). A guest gets nothing, without a call to the cashier.
 * Always 200, so CUT CLUB never shows an error for a missing card.
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get(clubCookieNames.session)?.value;
  if (!storeEnabled() || !token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return NextResponse.json(none, { headers });
  try {
    const parsed = lastVisitResponse.safeParse(await casherMemberRequest("/store/last-visit", { sessionToken: token }));
    return NextResponse.json(parsed.success ? parsed.data : none, { headers });
  } catch {
    return NextResponse.json(none, { headers });
  }
}
