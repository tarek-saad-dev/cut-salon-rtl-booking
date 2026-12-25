import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

const token = "a".repeat(43);
const req = (path: string, cookie = "") => new NextRequest("https://cutsaloon.com" + path, { headers: cookie ? { cookie } : {} });

describe("CUT CLUB sign-in cookie refresh", () => {
  it("gives a live sign-in cookie a fresh 180 days on a booking page, once a day", () => {
    const res = proxy(req("/book", `cutclub_session=${token}`));
    const set = res.headers.get("set-cookie") ?? "";
    expect(set).toContain(`cutclub_session=${token}`);
    expect(set).toContain("Max-Age=15552000");
    expect(set).toContain("cutclub_session_seen=1");
  });
  it("leaves the cookie alone when it was refreshed today, or there is none", () => {
    expect(proxy(req("/club", `cutclub_session=${token}; cutclub_session_seen=1`)).headers.get("set-cookie")).toBeNull();
    expect(proxy(req("/club")).headers.get("set-cookie")).toBeNull();
  });
  it("never sets a cookie on English pages", () => {
    expect(proxy(req("/en", `cutclub_session=${token}`)).headers.get("set-cookie")).toBeNull();
  });
});
