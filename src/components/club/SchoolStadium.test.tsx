import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import SchoolStadium from "./SchoolStadium";
import { clubSchoolResponse } from "@/lib/club/clubSchool";

const verified = {
  ok: true, status: "VERIFIED", expiresOn: "2027-08-31", capEgp: 75,
  school: { id: 3, kind: "SCHOOL", name: "مدرسة النصر", status: "ACTIVE",
    level: { level: 2, percent: 10, activeMembers: 12, open: true, maxPercent: 40, next: { level: 3, members: 20, percent: 15, membersNeeded: 8 } } },
  seats: ["أحمد", "عمر"], board: [{ id: 3, name: "مدرسة النصر", activeMembers: 12, percent: 10, mine: true }, { id: 4, name: "الرمل", activeMembers: 9, percent: 5, mine: false }],
  services: [{ proId: 7, name: "Hair Cut" }],
};

afterEach(() => vi.unstubAllGlobals());

describe("SchoolStadium", () => {
  it("accepts the casher answer", () => {
    expect(clubSchoolResponse.safeParse(verified).success).toBe(true);
  });
  it("shows the level, the next step and the board", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(verified), { status: 200 })));
    render(<SchoolStadium />);
    expect(await screen.findByTestId("club-school-percent")).toHaveTextContent("١٠");
    expect(screen.getByTestId("club-school-next")).toHaveTextContent("١٥");
    expect(screen.getByTestId("club-school-board")).toHaveTextContent("الرمل");
    expect(screen.getByTestId("club-school-stadium")).toBeInTheDocument();
  });
  it("hides itself while schools are switched off", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: false, code: "SCHOOLS_DISABLED" }), { status: 404 })));
    const { container } = render(<SchoolStadium />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
  it("lets a student name a new school", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.startsWith("/api/club/schools")) return new Response(JSON.stringify({ ok: true, schools: [] }), { status: 200 });
      if (init?.method === "POST") return new Response(JSON.stringify({ ...verified, status: "PENDING" }), { status: 200 });
      return new Response(JSON.stringify({ ok: true, status: "NONE", school: null, expiresOn: null, seats: [], board: [], services: [], capEgp: null }), { status: 200 });
    }));
    render(<SchoolStadium />);
    fireEvent.change(await screen.findByTestId("club-school-search"), { target: { value: "مدرسة النصر" } });
    fireEvent.click(await screen.findByTestId("club-school-add"));
    expect(await screen.findByTestId("club-school-pending")).toBeInTheDocument();
    const post = calls.find((c) => c.init?.method === "POST");
    expect(JSON.parse(String(post?.init?.body))).toEqual({ name: "مدرسة النصر", kind: "SCHOOL" });
  });
});

describe("SchoolStadium stories", () => {
  it("opens the school stories over the page from the ring beside the card", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(verified), { status: 200 })));
    render(<SchoolStadium />);
    fireEvent.click(await screen.findByTestId("club-school-story"));
    const frame = (await screen.findByTestId("cut-club-story-overlay")).querySelector("iframe");
    expect(frame?.getAttribute("src")).toBe("/cut-club-school-story.html?embed=1");
  });
  it("shows the three steps while the card waits for the cashier", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ...verified, status: "PENDING" }), { status: 200 })));
    render(<SchoolStadium />);
    expect(await screen.findByTestId("club-school-steps")).toHaveTextContent("ورّي الكارنيه للكاشير");
  });
});
