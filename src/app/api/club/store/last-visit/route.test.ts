import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const casher = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/lib/club/serverCasher", () => ({ casherMemberRequest: casher.request, clubCookieNames: { session: "cut_club_session" } }));
vi.mock("@/lib/store/serverStore", () => ({ storeEnabled: () => process.env.CUT_STORE_ENABLED === "true" }));
import { GET } from "./route";

const token = "a".repeat(43);
const req = (cookie?: string) => new NextRequest("https://cutsaloon.com/api/club/store/last-visit", { headers: cookie ? { cookie } : {} });
afterEach(() => { vi.unstubAllEnvs(); casher.request.mockReset(); });

describe("GET /api/club/store/last-visit", () => {
  it("a guest or a closed store gets nothing, without a call to the cashier", async () => {
    vi.stubEnv("CUT_STORE_ENABLED", "true");
    expect(await (await GET(req())).json()).toEqual({ ok: false, visit: null });
    vi.stubEnv("CUT_STORE_ENABLED", "false");
    expect(await (await GET(req(`cut_club_session=${token}`))).json()).toEqual({ ok: false, visit: null });
    expect(casher.request).not.toHaveBeenCalled();
  });
  it("passes the member's session and keeps only a valid answer", async () => {
    vi.stubEnv("CUT_STORE_ENABLED", "true");
    casher.request.mockResolvedValueOnce({ ok: true, visit: null });
    expect(await (await GET(req(`cut_club_session=${token}`))).json()).toEqual({ ok: true, visit: null });
    expect(casher.request).toHaveBeenCalledWith("/store/last-visit", { sessionToken: token });
    casher.request.mockResolvedValueOnce({ ok: true, visit: { bad: 1 } });
    expect(await (await GET(req(`cut_club_session=${token}`))).json()).toEqual({ ok: false, visit: null });
  });
});
