import { NextRequest, NextResponse } from "next/server";
import { checkoutRequest, createdOrderResponse } from "@/lib/store/orderContract";
import { casherStoreRequest, storeEnabled, StoreUpstreamError } from "@/lib/store/serverStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" };
const reply = (b: unknown, status = 200) => NextResponse.json(b, { status, headers });

// A small per-address brake so the form can't be used to flood the shop with fake holds.
const hits = new Map<string, { n: number; until: number }>();
function allow(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now > h.until) { hits.set(ip, { n: 1, until: now + 10 * 60_000 }); return true; }
  h.n += 1;
  return h.n <= 8;
}

/** POST /api/store/orders — guest checkout, pickup at a branch, pay there. Same origin only. */
export async function POST(req: NextRequest) {
  if (!storeEnabled()) return reply({ ok: false, code: "STORE_DISABLED" }, 404);
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.nextUrl.host) return reply({ ok: false, code: "FORBIDDEN" }, 403);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (!allow(ip)) return reply({ ok: false, code: "RATE_LIMITED" }, 429);
  const parsed = checkoutRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ ok: false, code: "INVALID_REQUEST" }, 400);
  try {
    const raw = await casherStoreRequest("/orders", { method: "POST", body: parsed.data });
    const ok = createdOrderResponse.safeParse(raw);
    if (!ok.success) return reply({ ok: false, code: "STORE_UNAVAILABLE" }, 502);
    return reply({ ok: true, orderNumber: ok.data.order.orderNumber, token: ok.data.order.token, grandTotal: ok.data.order.grandTotal }, 201);
  } catch (e) {
    if (e instanceof StoreUpstreamError && e.status >= 400 && e.status < 500) return reply({ ok: false, code: e.code }, e.status);
    return reply({ ok: false, code: "STORE_UNAVAILABLE" }, 503);
  }
}
