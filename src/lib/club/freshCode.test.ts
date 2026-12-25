import { afterEach, describe, expect, it, vi } from "vitest";
const ask = vi.hoisted(() => vi.fn());
vi.mock("@/components/club/FreshCodeDialog", () => ({ default: () => null }));
import * as fresh from "./freshCode";

describe("spending with a fresh WhatsApp code", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); ask.mockReset(); });
  const res = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

  it("passes any answer but RECENT_OTP_REQUIRED straight through", async () => {
    const f = vi.fn(async () => res(403, { ok: false, code: "SESSION_REQUIRED" }));
    vi.stubGlobal("fetch", f);
    const r = await fresh.spendFetch("/api/club/rewards/purchase", { method: "POST" });
    expect(r.status).toBe(403);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("cancelling the code spends nothing and answers 499", async () => {
    const f = vi.fn(async () => res(403, { ok: false, code: "RECENT_OTP_REQUIRED" }));
    vi.stubGlobal("fetch", f);
    vi.stubGlobal("document", undefined);
    const r = await fresh.spendFetch("/api/club/rewards/purchase", { method: "POST" });
    expect(r.status).toBe(499);
    expect(f).toHaveBeenCalledTimes(1);
  });
});
