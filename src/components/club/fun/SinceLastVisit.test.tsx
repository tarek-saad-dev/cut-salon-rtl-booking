import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import SinceLastVisitGift from "./SinceLastVisit";
import { diffSince, snapshotOf, tierRank, writeSnapshot } from "./sinceLastVisit";
import type { VerifiedClubMember } from "../CutClubExperience";
import * as sounds from "@/lib/sound/cutSounds";

const base: VerifiedClubMember = {
  displayName: "عميل", memberCode: "CC-1", tier: "Silver", coins: 100, promoCreditMinor: null, ownedVouchers: null,
  movements: [{ id: "m1", title: "زيارة", occurredAtLabel: "", coinsDelta: 30 }], upcomingBooking: null, completedVisits: 3,
  gems: { balance: 3, tierCode: "SILVER", tierName: "Silver", nextTier: null, history: [] },
};
const later = (over: Partial<VerifiedClubMember>): VerifiedClubMember => ({ ...base, ...over });

beforeEach(() => { window.localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks(); });

describe("since last visit", () => {
  it("ranks tiers and only counts a real step up", () => {
    expect(tierRank("Bronze")).toBe(1); expect(tierRank("Gold")).toBe(3); expect(tierRank("Black VIP")).toBe(4); expect(tierRank(null)).toBe(0);
    const prev = snapshotOf(base);
    expect(diffSince(prev, base)).toBeNull();
    expect(diffSince(null, base)).toBeNull();
    const up = later({ tier: "Gold", coins: 160, gems: { ...base.gems!, balance: 4 }, movements: [{ id: "m2", title: "زيارة", occurredAtLabel: "", coinsDelta: 25 }, ...base.movements!] });
    expect(diffSince(prev, up)).toEqual({ coins: 25, gems: 1, tier: "Gold" });
    // Spending alone is no news.
    expect(diffSince(prev, later({ coins: 40, movements: [{ id: "m3", title: "شرا", occurredAtLabel: "", coinsDelta: -60 }, ...base.movements!] }))).toBeNull();
    // A tier going down is no news either.
    expect(diffSince(prev, later({ tier: "Bronze" }))).toBeNull();
  });

  it("the first visit on a device only remembers; nothing shows", () => {
    render(<SinceLastVisitGift member={base} />);
    expect(screen.queryByTestId("club-since-last-visit")).toBeNull();
    expect(window.localStorage.getItem("cutclub.lastVisit.CC-1")).not.toBeNull();
  });

  it("shows the gift, plays the sounds only when opened, then forgets it", async () => {
    vi.useFakeTimers();
    const play = vi.spyOn(sounds, "playCutSound").mockImplementation(() => undefined);
    writeSnapshot("CC-1", snapshotOf(base));
    const now = later({ coins: 130, gems: { ...base.gems!, balance: 4 }, movements: [{ id: "m2", title: "زيارة", occurredAtLabel: "", coinsDelta: 30 }, ...base.movements!] });
    const { unmount } = render(<SinceLastVisitGift member={now} />);
    expect(screen.getByTestId("club-since-last-visit")).toBeTruthy();
    expect(play).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(screen.getByTestId("club-since-last-visit-open")); });
    expect(play).toHaveBeenCalledWith("coin", "club");
    await act(async () => { vi.advanceTimersByTime(700); });
    expect(play).toHaveBeenCalledWith("gem", "club");
    expect(screen.getByTestId("club-since-last-visit-list").textContent).toContain("+");
    unmount();
    vi.useRealTimers();
    render(<SinceLastVisitGift member={now} />);
    expect(screen.queryByTestId("club-since-last-visit")).toBeNull();
  });
});
