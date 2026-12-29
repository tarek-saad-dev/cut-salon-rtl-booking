import { NextRequest, NextResponse } from "next/server";
import { casherMemberRequest, clubCookieNames, UpstreamClubError } from "@/lib/club/serverCasher";
import { trialResponse } from "@/lib/store/storeContract";
import { storeEnabled } from "@/lib/store/serverStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" };
const fail = (code: string, status: number) => NextResponse.json({ ok: false, code }, { status, headers });

/** «جرّبه في زيارتك الجاية»: the signed-in member asks to try a store product at the next visit. */
export async function POST(req: NextRequest) {
  if (!storeEnabled()) return fail("STORE_DISABLED", 404);
  // Same origin and the verified opaque cookie, never caller identity.
  const origin = process.env.CUT_CLUB_PUBLIC_ORIGIN || (process.env.NODE_ENV === "production" ? "https://cutsaloon.com" : req.nextUrl.origin);
  if (req.headers.get("origin") !== origin || !req.headers.get("content-type")?.startsWith("application/json")) return fail("ORIGIN_REQUIRED", 403);
  const token = req.cookies.get(clubCookieNames.session)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return fail("SESSION_REQUIRED", 401);
  const body = (await req.json().catch(() => null)) as { slug?: unknown } | null;
  const slug = typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return fail("INVALID_REQUEST", 400);
  try {
    const parsed = trialResponse.safeParse(await casherMemberRequest("/store/trials", { method: "POST", sessionToken: token, body: { slug } }));
    return parsed.success ? NextResponse.json(parsed.data, { headers }) : fail("TRIAL_UNAVAILABLE", 503);
  } catch (e) {
    if (e instanceof UpstreamClubError) {
      if (e.status === 401) return fail("SESSION_REQUIRED", 401);
      if (e.status === 404) return fail("PRODUCT_NOT_FOUND", 404);
      if (e.status === 409) return fail(e.code === "PROFILE_REQUIRED" ? "PROFILE_REQUIRED" : "TRIAL_UNAVAILABLE", 409);
    }
    return fail("TRIAL_UNAVAILABLE", 503);
  }
}
