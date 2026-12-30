import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import StudentArena from "./StudentArena";
import StudentTile from "./StudentTile";
import { clubSchoolResponse } from "@/lib/club/clubSchool";

const verified = {
  ok: true, status: "VERIFIED", expiresOn: "2027-08-31", capEgp: 75,
  school: { id: 3, kind: "SCHOOL", name: "مدرسة النصر", status: "ACTIVE",
    level: { level: 2, percent: 10, activeMembers: 12, open: true, maxPercent: 40, next: { level: 3, members: 20, percent: 15, membersNeeded: 8 } } },
  seats: ["أحمد", "عمر"], board: [{ id: 3, name: "مدرسة النصر", activeMembers: 12, percent: 10, mine: true }, { id: 4, name: "الرمل", activeMembers: 9, percent: 5, mine: false }],
  services: [{ proId: 7, name: "Hair Cut" }],
};

afterEach(() => vi.unstubAllGlobals());

describe("School page", () => {
  it("accepts the casher answer", () => {
    expect(clubSchoolResponse.safeParse(verified).success).toBe(true);
  });
  it("shows the level, the next step and the board", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(verified), { status: 200 })));
    render(<StudentArena kind="SCHOOL" />);
    expect(await screen.findByTestId("club-school-percent")).toHaveTextContent("١٠");
    expect(screen.getByTestId("club-school-next")).toHaveTextContent("١٥");
    expect(screen.getByTestId("club-school-board")).toHaveTextContent("الرمل");
    expect(screen.getByTestId("club-school-stadium")).toBeInTheDocument();
  });
  it("says schools are off and leads back while schools are switched off", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: false, code: "SCHOOLS_DISABLED" }), { status: 404 })));
    const go = vi.fn();
    render(<StudentArena kind="SCHOOL" go={go} />);
    expect(await screen.findByTestId("club-student-off")).toHaveTextContent("المدارس مش متاحة دلوقتي");
    fireEvent.click(screen.getByTestId("club-student-back"));
    expect(go).toHaveBeenCalledWith("home");
  });
  it("lets a student name a new school", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.startsWith("/api/club/schools")) return new Response(JSON.stringify({ ok: true, schools: [] }), { status: 200 });
      if (init?.method === "POST") return new Response(JSON.stringify({ ...verified, status: "PENDING" }), { status: 200 });
      return new Response(JSON.stringify({ ok: true, status: "NONE", school: null, expiresOn: null, seats: [], board: [], services: [], capEgp: null }), { status: 200 });
    }));
    render(<StudentArena kind="SCHOOL" />);
    fireEvent.change(await screen.findByTestId("club-school-search"), { target: { value: "مدرسة النصر" } });
    fireEvent.click(await screen.findByTestId("club-school-add"));
    expect(await screen.findByTestId("club-school-pending")).toBeInTheDocument();
    const post = calls.find((c) => c.init?.method === "POST");
    expect(JSON.parse(String(post?.init?.body))).toEqual({ name: "مدرسة النصر", kind: "SCHOOL" });
  });
});

describe("School stories", () => {
  it("opens the school stories over the page from the ring beside the card", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(verified), { status: 200 })));
    render(<StudentArena kind="SCHOOL" />);
    fireEvent.click(await screen.findByTestId("club-school-story"));
    const frame = (await screen.findByTestId("cut-club-story-overlay")).querySelector("iframe");
    expect(frame?.getAttribute("src")).toBe("/cut-club-school-story.html?embed=1");
  });
  it("shows the three steps while the card waits for the cashier", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ...verified, status: "PENDING" }), { status: 200 })));
    render(<StudentArena kind="SCHOOL" />);
    expect(await screen.findByTestId("club-school-steps")).toHaveTextContent("ورّي الكارنيه للكاشير");
  });
});

const crewAnswer = {
  ...verified, capEgp: 50,
  school: { id: 7, kind: "UNIVERSITY", name: "شلة هندسة · جامعة طنطا", status: "ACTIVE",
    level: { level: 1, percent: 5, activeMembers: 5, open: true, maxPercent: 20, next: { level: 1, members: 6, percent: 6, membersNeeded: 1 } } },
  board: [{ id: 7, name: "شلة هندسة · جامعة طنطا", activeMembers: 5, percent: 5, mine: true }, { id: 8, name: "تجارة · طنطا", activeMembers: 3, percent: 3, mine: false }],
  crew: { code: "TK7H2Q", crewName: "شلة هندسة", university: "جامعة طنطا", isFounder: true, maxMembers: 20, percentPerMember: 1, minMembersToOpen: 2, milestones: [5, 10, 15, 20],
    members: [
      { memberId: null, name: "عمر", checked: true, founder: true, me: true },
      ...["أحمد", "يوسف", "مازن", "كريم"].map((name) => ({ memberId: null, name, checked: true, founder: false, me: false })),
      { memberId: 31, name: "حسن", checked: false, founder: false, me: false },
    ] },
};

describe("University crews", () => {
  it("accepts the crew answer", () => {
    expect(clubSchoolResponse.safeParse(crewAnswer).success).toBe(true);
  });
  it("shows the crew circle, the free seats and the invite code", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(crewAnswer), { status: 200 })));
    render(<StudentArena kind="UNIVERSITY" />);
    expect(await screen.findByTestId("club-crew-circle")).toBeInTheDocument();
    expect(screen.getByTestId("club-school-next")).toHaveTextContent("فاضل ٥ وتوصلوا ١٠%");
    expect(screen.getByTestId("club-crew-code-chip")).toHaveTextContent("TK7H2Q");
    expect(screen.getByTestId("club-crew-members")).toHaveTextContent("مستني الكارنيه");
    expect(screen.queryByTestId("club-school-stadium")).toBeNull();
  });
  it("lets the founder free a seat that waits for the card", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => { calls.push({ url, init }); return new Response(JSON.stringify(crewAnswer), { status: 200 }); }));
    render(<StudentArena kind="UNIVERSITY" />);
    fireEvent.click(await screen.findByLabelText("شيل حسن من الجروب"));
    await waitFor(() => expect(calls.some((c) => c.url === "/api/club/crew" && c.init?.method === "DELETE")).toBe(true));
    expect(JSON.parse(String(calls.find((c) => c.init?.method === "DELETE")?.init?.body))).toEqual({ memberId: 31 });
  });
  it("founds a crew from the university choice", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (init?.method === "POST") return new Response(JSON.stringify({ ...crewAnswer, status: "PENDING" }), { status: 200 });
      return new Response(JSON.stringify({ ok: true, status: "NONE", school: null, expiresOn: null, seats: [], board: [], services: [], capEgp: null }), { status: 200 });
    }));
    render(<StudentArena kind="UNIVERSITY" />);
    fireEvent.click(await screen.findByTestId("club-crew-mode-create"));
    fireEvent.change(screen.getByTestId("club-crew-name"), { target: { value: "شلة هندسة" } });
    fireEvent.change(screen.getByTestId("club-crew-university"), { target: { value: "جامعة طنطا" } });
    fireEvent.click(screen.getByTestId("club-crew-create"));
    expect(await screen.findByTestId("club-crew")).toBeInTheDocument();
    const post = calls.find((c) => c.init?.method === "POST");
    expect(post?.url).toBe("/api/club/crew");
    expect(JSON.parse(String(post?.init?.body))).toEqual({ action: "create", crewName: "شلة هندسة", university: "جامعة طنطا" });
  });
});

describe("Student next step", () => {
  it("tells a waiting school member to show the card, with a booking link", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ...verified, status: "PENDING" }), { status: 200 })));
    render(<StudentArena kind="SCHOOL" />);
    expect(await screen.findByTestId("club-student-next")).toHaveTextContent("ورّي كارنيه المدرسة للكاشير");
    expect(screen.getByTestId("club-school-book")).toHaveAttribute("href", "/book");
  });
  it("tells a crew founder alone to send the link first", async () => {
    const solo = { ...crewAnswer, status: "PENDING", school: { ...crewAnswer.school, level: { ...crewAnswer.school.level, open: false, percent: 0, activeMembers: 0 } },
      crew: { ...crewAnswer.crew, seatsTaken: 1, members: [{ memberId: null, name: "عمر", checked: false, state: "WAITING", founder: true, me: true }] } };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(solo), { status: 200 })));
    render(<StudentArena kind="UNIVERSITY" />);
    expect(await screen.findByTestId("club-student-next")).toHaveTextContent("ابعت اللينك لصاحب واحد على الأقل");
    expect(screen.getByTestId("club-crew-share")).toBeInTheDocument();
  });
  it("shows a crew member that only the cashier can move them to an invite", async () => {
    window.localStorage.setItem("cutclub-crew-invite", JSON.stringify({ code: "ABC234", at: Date.now() }));
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url.startsWith("/api/club/crew?")
      ? new Response(JSON.stringify({ ok: true, crew: { crewName: "تجارة", university: "طنطا", founder: "علي", seatsTaken: 3, maxMembers: 20, percent: 3, maxPercent: 20, full: false } }), { status: 200 })
      : new Response(JSON.stringify(crewAnswer), { status: 200 })));
    render(<StudentArena kind="UNIVERSITY" />);
    expect(await screen.findByTestId("club-crew-invite-locked")).toBeInTheDocument();
    expect(screen.queryByTestId("club-crew-accept")).toBeNull();
    window.localStorage.clear();
  });
  it("keeps the card and explains a wrong crew code", async () => {
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => init?.method === "POST"
      ? new Response(JSON.stringify({ ok: false, code: "CREW_NOT_FOUND" }), { status: 404 })
      : new Response(JSON.stringify({ ok: true, status: "NONE", school: null, expiresOn: null, seats: [], board: [], services: [], capEgp: null }), { status: 200 })));
    render(<StudentArena kind="UNIVERSITY" />);
    fireEvent.click(await screen.findByTestId("club-crew-mode-code"));
    fireEvent.change(screen.getByTestId("club-crew-code"), { target: { value: "abc234" } });
    fireEvent.click(screen.getByTestId("club-crew-enter"));
    expect(await screen.findByRole("alert")).toHaveTextContent("مفيش جروب بالكود ده");
  });
});

describe("Game pages", () => {
  it("lights one mission at a time in the quest log", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ...verified, status: "PENDING" }), { status: 200 })));
    render(<StudentArena kind="SCHOOL" />);
    const log = await screen.findByTestId("club-student-quests");
    expect(log.querySelectorAll("[data-state=now]")).toHaveLength(1);
    expect(log.querySelector("[data-state=now]")).toHaveTextContent("ورّي كارنيه المدرسة للكاشير");
    expect(screen.getByTestId("club-student-road")).toBeInTheDocument();
  });
  it("sends a crew member who opens the school page to their crew", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(crewAnswer), { status: 200 })));
    const go = vi.fn();
    render(<StudentArena kind="SCHOOL" go={go} />);
    fireEvent.click(await screen.findByTestId("club-student-go-mine"));
    expect(go).toHaveBeenCalledWith("crew");
  });
  it("celebrates once when the discount went up since the last visit", async () => {
    window.localStorage.setItem("cutclub-student-last-v1-SCHOOL-3", "5");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(verified), { status: 200 })));
    render(<StudentArena kind="SCHOOL" />);
    expect(await screen.findByTestId("club-student-levelup")).toHaveTextContent("١٠%");
    expect(window.localStorage.getItem("cutclub-student-last-v1-SCHOOL-3")).toBe("10");
    window.localStorage.clear();
  });
});

describe("Student tile on the home", () => {
  it("shows both doors to a student with nothing yet", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: true, status: "NONE", school: null, expiresOn: null, seats: [], board: [], services: [], capEgp: null }), { status: 200 })));
    const go = vi.fn();
    render(<StudentTile go={go} />);
    fireEvent.click(await screen.findByTestId("club-student-tile-crew"));
    expect(go).toHaveBeenCalledWith("crew");
  });
  it("shows the school, its discount and opens the school page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(verified), { status: 200 })));
    const go = vi.fn();
    render(<StudentTile go={go} />);
    const tile = await screen.findByTestId("club-student-tile");
    expect(tile).toHaveTextContent("مدرسة النصر");
    expect(tile).toHaveTextContent("١٠%");
    fireEvent.click(tile);
    expect(go).toHaveBeenCalledWith("school");
  });
  it("stays hidden while schools are off", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: false }), { status: 404 })));
    const { container } = render(<StudentTile />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
