import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", async (orig) => ({ ...(await orig<typeof import("next/navigation")>()), useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }) }));
import CutClubExperience from "../CutClubExperience";
import { DEMO, DEMO_MEMBER, demoDraw } from "./demoData";
import { rarityOf } from "./MysteryBoxReveal";
import ClubFunPreviewPage from "@/app/club/preview/page";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("CUT CLUB playful look", () => {
  it("stays the old look, with no mascot, while the switch is off", () => {
    render(<CutClubExperience member={DEMO_MEMBER} initialArea="wallet" />);
    expect(screen.getByTestId("cut-club-experience")).toHaveAttribute("data-fun-ui", "off");
    expect(screen.queryByTestId("shanabo")).not.toBeInTheDocument();
    expect(screen.queryByTestId("club-fun-hero")).not.toBeInTheDocument();
  });
  it("greets the member with Shanabo, balances and the next tier when on", () => {
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="wallet" />);
    expect(screen.getByTestId("cut-club-experience")).toHaveAttribute("data-fun-ui", "on");
    expect(screen.getByTestId("club-fun-hero")).toHaveTextContent("يا كريم");
    expect(screen.getAllByTestId("shanabo").length).toBeGreaterThan(0);
    expect(screen.getByTestId("club-fun-tier-bar")).toHaveAttribute("aria-valuenow", "40");
    expect(screen.getByTestId("club-fun-hero")).toHaveTextContent("فاضلك 6 جواهر وتبقى Gold");
  });
  it("draws the gem path with one stop per gem and marks what the member reached", () => {
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="memberships" />);
    expect(screen.getByTestId("club-tier-path")).toBeInTheDocument();
    expect(screen.getByTestId("club-tier-stop-4")).toHaveAttribute("data-reached", "true");
    expect(screen.getByTestId("club-tier-stop-5")).toHaveAttribute("data-reached", "false");
    expect(screen.getByTestId("club-tier-stop-10")).toHaveTextContent("GOLD");
  });
  it("shows the playful referral code and tree from the preview data without any request", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("no network in preview"));
    vi.stubGlobal("fetch", fetchMock);
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="referrals" />);
    expect(await screen.findByText("KARIM-DEMO")).toBeInTheDocument();
    expect(await screen.findByTestId("club-referral-tree")).toBeInTheDocument();
    expect(screen.getAllByTestId("club-fun-tree-person")).toHaveLength(4);
    expect(screen.getByTestId("club-referral-tree-next")).toHaveTextContent("فاضل صاحب واحد بس");
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("names a prize's rarity: free is legendary, 50% is rare, 20% is common", () => {
    expect(rarityOf({ kind: "FREE_SERVICE", discountPercent: null }).key).toBe("legendary");
    expect(rarityOf({ kind: "DISCOUNT_PERCENT", discountPercent: 50 }).key).toBe("rare");
    expect(rarityOf({ kind: "DISCOUNT_PERCENT", discountPercent: 20 }).key).toBe("common");
  });
  it("weights the preview's stand-in draw by the published chances", () => {
    const prizes = DEMO.catalog.boxes![0].prizes;
    expect(demoDraw(prizes, 0)).toBe(0);
    expect(demoDraw(prizes, 0.7)).toBe(1);
    expect(demoDraw(prizes, 0.999)).toBe(4);
  });
});

describe("CUT CLUB preview page", () => {
  it("is not found unless the preview switch is on", async () => {
    vi.stubEnv("CUT_CLUB_FUN_UI_PREVIEW", "");
    await expect(ClubFunPreviewPage({ searchParams: Promise.resolve({}) })).rejects.toThrow();
  });
  it("renders the sample member in the playful look when the preview switch is on", async () => {
    vi.stubEnv("CUT_CLUB_FUN_UI_PREVIEW", "true");
    render(await ClubFunPreviewPage({ searchParams: Promise.resolve({ area: "memberships" }) }));
    expect(screen.getByText(/بيانات تجريبية/)).toBeInTheDocument();
    expect(screen.getByTestId("club-tier-path")).toBeInTheDocument();
  });
});
