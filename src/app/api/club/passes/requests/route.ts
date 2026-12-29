import { NextRequest, NextResponse } from "next/server";
import { casherMemberRequest, clubCookieNames, UpstreamClubError } from "@/lib/club/serverCasher";
import { cutPassClubEnabled, passCancelResponse, passRequestResponse } from "@/lib/club/passesContract";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" };
const fail = (code: string, status: number) => NextResponse.json({ ok: false, code }, { status, headers });
const KNOWN = new Set(["PROFILE_REQUIRED", "TOO_MANY_REQUESTS", "PASS_NOT_FOUND", "CUT_PASS_DISABLED", "CUT_PASS_NOT_READY"]);

/** Same origin and the verified opaque cookie only; the cashier takes identity from the session, never from here. */
async function forward(req: NextRequest, method: "POST" | "DELETE", key: "passProductId" | "requestId") {
  if (!cutPassClubEnabled()) return fail("CUT_PASS_DISABLED", 404);
  const origin = process.env.CUT_CLUB_PUBLIC_ORIGIN || (process.env.NODE_ENV === "production" ? "https://cutsaloon.com" : req.nextUrl.origin);
  if (req.headers.get("origin") !== origin || !req.headers.get("content-type")?.startsWith("application/json")) return fail("ORIGIN_REQUIRED", 403);
  const token = req.cookies.get(clubCookieNames.session)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return fail("SESSION_REQUIRED", 401);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = Number(body?.[key]);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) return fail("INVALID_REQUEST", 400);
  try {
    const raw = await casherMemberRequest("/passes/requests", { method, sessionToken: token, body: { [key]: id } });
    const parsed = (method === "POST" ? passRequestResponse : passCancelResponse).safeParse(raw);
    return parsed.success ? NextResponse.json(parsed.data, { headers }) : fail("CUT_PASS_UNAVAILABLE", 503);
  } catch (e) {
    if (e instanceof UpstreamClubError) {
      if (e.status === 401) return fail("SESSION_REQUIRED", 401);
      if (KNOWN.has(e.code)) return fail(e.code, e.status >= 400 && e.status < 500 ? e.status : 409);
    }
    return fail("CUT_PASS_UNAVAILABLE", 503);
  }
}

/** «اطلبه وادفعه في الفرع»: no money moves; the card starts on the cashier's invoice. */
export async function POST(req: NextRequest) { return forward(req, "POST", "passProductId"); }
/** The member takes back a request they haven't paid for yet. */
export async function DELETE(req: NextRequest) { return forward(req, "DELETE", "requestId"); }
