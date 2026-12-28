import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const upstream = vi.hoisted(() => ({ fn: vi.fn() }));
vi.mock("@/lib/store/serverStore", () => ({
  storeEnabled: () => process.env.CUT_STORE_ENABLED === "true",
  casherStoreRequest: upstream.fn,
  StoreUpstreamError: class StoreUpstreamError extends Error { constructor(public status: number, public code: string) { super(code); } },
}));
import { POST } from "@/app/api/store/orders/route";

const body = {
  idempotencyKey: "abcdefghijklmnop1234", customerName: "كريم", customerPhone: "01000000001", fulfillmentType: "PICKUP_BRANCH",
  branchId: 1, bookingCode: null, paymentMethod: "PAY_AT_BRANCH", note: null, lines: [{ variantId: 1, qty: 1 }],
};
const post = (b: unknown, origin = "https://cutsaloon.com") => POST(new NextRequest("https://cutsaloon.com/api/store/orders", {
  method: "POST", body: JSON.stringify(b), headers: { origin, "content-type": "application/json", "x-forwarded-for": "10.0.0." + Math.random() },
}));

afterEach(() => { vi.unstubAllEnvs(); upstream.fn.mockReset(); });

describe("POST /api/store/orders", () => {
  it("is closed while the store switch is off", async () => {
    expect((await post(body)).status).toBe(404);
    expect(upstream.fn).not.toHaveBeenCalled();
  });
  it("refuses other sites, prices in the body and delivery", async () => {
    vi.stubEnv("CUT_STORE_ENABLED", "true");
    expect((await post(body, "https://evil.example")).status).toBe(403);
    expect((await post({ ...body, unitPrice: 1 })).status).toBe(400);
    expect((await post({ ...body, fulfillmentType: "DELIVERY" })).status).toBe(400);
    expect(upstream.fn).not.toHaveBeenCalled();
  });
  it("passes a clean order on and answers with the order link only", async () => {
    vi.stubEnv("CUT_STORE_ENABLED", "true");
    upstream.fn.mockResolvedValue({ ok: true, order: { orderId: 5, orderNumber: "CS26-00005", token: "a".repeat(43), status: "PLACED", grandTotal: 350, branchId: 1, replay: false } });
    const r = await post(body);
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ ok: true, orderNumber: "CS26-00005", token: "a".repeat(43), grandTotal: 350 });
    expect(upstream.fn).toHaveBeenCalledWith("/orders", { method: "POST", body });
  });
  it("passes on a stock refusal so the cart can explain it", async () => {
    vi.stubEnv("CUT_STORE_ENABLED", "true");
    const { StoreUpstreamError } = await import("@/lib/store/serverStore");
    upstream.fn.mockRejectedValue(new StoreUpstreamError(409, "OUT_OF_STOCK"));
    const r = await post(body);
    expect(r.status).toBe(409);
    expect((await r.json()).code).toBe("OUT_OF_STOCK");
  });
});
