import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { casherMemberRequest, clubCookieNames, UpstreamClubError } from "@/lib/club/serverCasher";
import { bookingQuoteResponse } from "@/lib/club/bookingQuoteContract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex" };
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });

const sameOrigin = (req: NextRequest) => {
  const expected = process.env.CUT_CLUB_PUBLIC_ORIGIN || (process.env.NODE_ENV === "production" ? "https://cutsaloon.com" : req.nextUrl.origin);
  return req.headers.get("origin") === expected && req.headers.get("content-type")?.startsWith("application/json") === true;
};

/** The signed-in member's own price for a booking selection. No session = 401, the page shows catalog prices. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return reply({ ok: false, code: "ORIGIN_REQUIRED" }, 403);
  const token = (await cookies()).get(clubCookieNames.session)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return reply({ ok: false, code: "SESSION_REQUIRED" }, 401);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const serviceIds = Array.isArray(body?.serviceIds) ? body!.serviceIds.filter((x) => Number.isSafeInteger(x) && (x as number) > 0).slice(0, 12) : [];
  const excludedRefs = Array.isArray(body?.excludedRefs) ? body!.excludedRefs.filter((x) => typeof x === "string" && x.length <= 80).slice(0, 20) : [];
  const branchCode = typeof body?.branchCode === "string" ? body.branchCode.slice(0, 40) : "";
  const at = typeof body?.at === "string" ? body.at.slice(0, 40) : null;
  try {
    const raw = await casherMemberRequest("/booking/quote", { method: "POST", sessionToken: token, body: { branchCode, serviceIds, excludedRefs, at } });
    const parsed = bookingQuoteResponse.safeParse(raw);
    if (!parsed.success) return reply({ ok: false, code: "UPSTREAM_INVALID" }, 502);
    return reply(parsed.data);
  } catch (e) {
    if (e instanceof UpstreamClubError && [400, 401, 404, 409].includes(e.status)) return reply({ ok: false, code: e.code }, e.status);
    return reply({ ok: false, code: "PRICING_UNAVAILABLE" }, 503);
  }
}
