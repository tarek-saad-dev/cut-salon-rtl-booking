import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));
import CutClubExperience, { type VerifiedClubMember } from "./CutClubExperience";
import { z } from "zod";
import { clubGems } from "@/lib/club/clubGems";
// Same optional placement as the wallet schema in serverCasher.
const wallet = z.object({ gems: clubGems.optional() }).passthrough();

const base = {
  displayName: "مستخدم اختبار", memberCode: "CC-000007", tier: "فضي", coins: 155, promoCreditMinor: null,
  ownedVouchers: [], movements: [], upcomingBooking: null, completedVisits: 4, linkStatus: "ACTIVE" as const,
};
const gems = {
  balance: 4, tierCode: "SILVER" as const, tierName: "فضي",
  nextTier: { code: "GOLD" as const, name: "ذهبي", gemsNeeded: 6 },
  history: [{ id: "REF-31", title: "صاحب جه بكودك ودفع أول فاتورة", occurredAt: "2026-12-22T10:00:00.000Z", gemsDelta: 1 }],
};

describe("CUT CLUB wallet contract with gems", () => {
  it("accepts the wallet with and without gems, so the site works before and after the switch", () => {
    expect(wallet.safeParse(base).success).toBe(true);
    const parsed = wallet.safeParse({ ...base, gems });
    expect(parsed.success && parsed.data.gems?.balance).toBe(4);
  });
  it("rejects malformed gems instead of showing invented numbers", () => {
    expect(clubGems.safeParse({ ...gems, balance: -1 }).success).toBe(false);
    expect(clubGems.safeParse({ ...gems, tierCode: "VIP" }).success).toBe(false);
    expect(clubGems.safeParse({ ...gems, extra: 1 }).success).toBe(false);
  });
});

describe("CUT CLUB gems on the website", () => {
  const member = { ...base, gems } as VerifiedClubMember;
  it("shows gems and the next tier on the wallet", () => {
    render(<CutClubExperience member={member} initialArea="wallet" />);
    const card = screen.getByTestId("cut-club-card-gems");
    expect(card).toHaveTextContent("4");
    expect(card).toHaveTextContent("فاضلك 6 جواهر على ذهبي");
    expect(screen.getAllByText("جواهر").length).toBeGreaterThan(0);
  });
  it("shows the tier ladder with thresholds, marks the member's gem tier and lists gem history", () => {
    render(<CutClubExperience member={member} initialArea="memberships" />);
    expect(screen.getByTestId("cut-club-tier-silver")).toHaveAttribute("aria-current", "true");
    expect(screen.getByTestId("cut-club-tier-silver")).toHaveTextContent("3 جواهر");
    expect(screen.getByTestId("cut-club-tier-gold")).toHaveTextContent("10 جواهر");
    expect(screen.getByTestId("cut-club-gems-balance")).toHaveTextContent("4");
    expect(within(screen.getByLabelText("جواهري")).getByText("صاحب جه بكودك ودفع أول فاتورة")).toBeInTheDocument();
  });
  it("shows no gem numbers while gems are off or for a visitor", () => {
    render(<CutClubExperience member={base as VerifiedClubMember} initialArea="wallet" />);
    expect(screen.queryByTestId("cut-club-card-gems")).not.toBeInTheDocument();
    render(<CutClubExperience member={null} initialArea="memberships" />);
    expect(screen.queryByTestId("cut-club-gems-balance")).not.toBeInTheDocument();
    expect(screen.getByText("جواهرك خاصة بحسابك")).toBeInTheDocument();
  });
});
