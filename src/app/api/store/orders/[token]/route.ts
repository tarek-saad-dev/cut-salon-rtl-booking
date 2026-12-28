import { NextRequest, NextResponse } from "next/server";
import { orderViewResponse } from "@/lib/store/orderContract";
import { casherStoreRequest, storeEnabled, StoreUpstreamError } from "@/lib/store/serverStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "X-Robots-Tag": "noindex", "X-Content-Type-Options": "nosniff" };
const reply = (b: unknown, status = 200) => NextResponse.json(b, { status, headers });
const valid = (t: string) => /^[A-Za-z0-9_-]{43}$/.test(t);

/** GET — order tracking through the private order link. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!storeEnabled() || !valid(token)) return reply({ ok: false, code: "NOT_FOUND" }, 404);
  try {
    const ok = orderViewResponse.safeParse(await casherStoreRequest(`/orders/${token}`));
    return ok.success ? reply(ok.data) : reply({ ok: false, code: "STORE_UNAVAILABLE" }, 502);
  } catch (e) {
    if (e instanceof StoreUpstreamError && e.status === 404) return reply({ ok: false, code: "NOT_FOUND" }, 404);
    return reply({ ok: false, code: "STORE_UNAVAILABLE" }, 503);
  }
}

/** DELETE — the customer cancels before the shop confirms. Same origin only. */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!storeEnabled() || !valid(token)) return reply({ ok: false, code: "NOT_FOUND" }, 404);
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.nextUrl.host) return reply({ ok: false, code: "FORBIDDEN" }, 403);
  try {
    await casherStoreRequest(`/orders/${token}`, { method: "DELETE" });
    return reply({ ok: true });
  } catch (e) {
    if (e instanceof StoreUpstreamError && e.status < 500) return reply({ ok: false, code: e.code }, e.status);
    return reply({ ok: false, code: "STORE_UNAVAILABLE" }, 503);
  }
}
