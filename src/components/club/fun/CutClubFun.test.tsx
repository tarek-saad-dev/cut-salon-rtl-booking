import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", async (orig) => ({ ...(await orig<typeof import("next/navigation")>()),
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }), usePathname: () => "/club" }));
// The site's own bars need the app's providers; stand-ins mark where they render.
vi.mock("@/components/MainNav", () => ({ default: () => <header data-main-nav="" /> }));
vi.mock("@/components/GlobalMobileNav", () => ({ default: () => <header data-global-mobile-nav="" /> }));
import CutClubExperience from "../CutClubExperience";
import { DEMO, DEMO_MEMBER, demoDraw } from "./demoData";
import { rarityOf } from "./MysteryBoxReveal";
import { friendsWord, milestonePrize } from "./useClubData";
import { plantStage } from "./InviteCard";
import { tabFor } from "./FunShell";
import { prizeParts } from "./PrizeOrbit";
import ClubFunPreviewPage from "@/app/club/preview/page";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });
const noNetwork = () => { const f = vi.fn().mockRejectedValue(new Error("no network in preview")); vi.stubGlobal("fetch", f); return f; };

describe("CUT CLUB playful look", () => {
  it("stays the old look, with no mascot, while the switch is off", () => {
    render(<CutClubExperience member={DEMO_MEMBER} initialArea="wallet" />);
    expect(screen.getByTestId("cut-club-experience")).toHaveAttribute("data-fun-ui", "off");
    expect(screen.queryByTestId("shanabo")).not.toBeInTheDocument();
  });
  it("puts the referral code, the plant and one big share button on the home page", () => {
    const f = noNetwork();
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="home" />);
    const card = screen.getByTestId("club-invite-card");
    expect(within(card).getByTestId("club-code-ticket")).toHaveTextContent("KARIM-DEMO");
    expect(within(card).getByTestId("club-share-whatsapp")).toHaveAttribute("href", expect.stringContaining("KARIM-DEMO"));
    expect(screen.getByTestId("club-grow-line")).toHaveTextContent("كل صاحب يجي بكودك");
    expect(screen.getByTestId("club-grow-line")).toHaveTextContent("+٢٥");
    expect(within(card).getAllByTestId("club-friend")).toHaveLength(4);
    expect(screen.getAllByTestId("club-seed")).toHaveLength(1);
    expect(screen.getByTestId("club-gift-total")).toHaveTextContent("٥٠");
    expect(screen.getByTestId("club-path-left")).toHaveTextContent("فاضلك صاحب واحد على الهدية الكبيرة");
    expect(f).not.toHaveBeenCalled();
  });
  it("keeps the top calm: the how-it-works story sits inside the code card, no sound button above", () => {
    noNetwork();
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi story initialArea="home" />);
    expect(within(screen.getByTestId("club-invite-card")).getByTestId("cut-club-story-ring")).toBeInTheDocument();
    expect(screen.getAllByTestId("cut-club-story-ring")).toHaveLength(1);
    expect(screen.queryByTestId("club-sound-toggle")).not.toBeInTheDocument();
  });
  it("opens the send-your-code sheet from a glowing seed", () => {
    noNetwork();
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="home" />);
    fireEvent.click(screen.getByTestId("club-seed"));
    const sheet = screen.getByTestId("club-share-sheet");
    expect(within(sheet).getByText("KARIM-DEMO")).toBeInTheDocument();
    expect(within(sheet).getByRole("link", { name: /واتساب/ })).toBeInTheDocument();
  });
  it("asks before opening the box, then reveals one of the listed prizes without any request", async () => {
    const f = noNetwork();
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="rewards" />);
    fireEvent.click(screen.getByTestId("club-open-box"));
    const sheet = screen.getByTestId("club-confirm-sheet");
    expect(sheet).toHaveTextContent("هتدفع ٦٠ كوين، ورصيدك هيبقى ١٢٥ كوين");
    fireEvent.click(within(sheet).getByRole("button", { name: "افتح الصندوق" }));
    expect(await screen.findByTestId("club-box-prize", {}, { timeout: 3000 })).toHaveTextContent("بروتين شعر قصير");
    expect(screen.getByTestId("club-box-rarity")).toHaveAttribute("data-rarity", "legendary");
    expect(f).not.toHaveBeenCalled();
  });
  it("spins the box's prizes around it with big percentages, and folds them back", () => {
    noNetwork();
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="rewards" />);
    expect(screen.queryByTestId("mystery-box-odds")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("mystery-box-art"));
    const ring = screen.getByTestId("mystery-box-odds");
    const prizes = within(ring).getAllByTestId("mystery-box-prize");
    expect(prizes).toHaveLength(5);
    expect(prizes[0]).toHaveAttribute("aria-label", expect.stringContaining("خصم 20% على الحلاقة"));
    expect(within(prizes[0]).getByTestId("club-prize-3d")).toHaveTextContent("20%");
    expect(within(prizes[4]).getByTestId("club-prize-3d")).toHaveTextContent("ببلاش");
    expect(screen.getByTestId("mystery-box-stage")).toHaveAttribute("data-open", "true");
    fireEvent.click(screen.getByTestId("mystery-box-odds-toggle"));
    expect(screen.getByTestId("mystery-box-stage")).toHaveAttribute("data-open", "false");
  });
  it("pins ready vouchers at the top and adds a new one the moment it is won", async () => {
    noNetwork();
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="rewards" />);
    const pin = screen.getByTestId("club-voucher-pin");
    expect(pin).toHaveAttribute("data-count", "1");
    expect(pin).toHaveTextContent("خصم 20% على الحلاقة");
    fireEvent.click(screen.getByTestId("club-open-box"));
    fireEvent.click(within(screen.getByTestId("club-confirm-sheet")).getByRole("button", { name: "افتح الصندوق" }));
    await screen.findByTestId("club-box-prize", {}, { timeout: 3000 });
    expect(screen.getByTestId("club-voucher-pin")).toHaveAttribute("data-count", "2");
    expect(screen.getByTestId("club-voucher-pin")).toHaveTextContent("كسبتها");
    fireEvent.click(screen.getByTestId("club-voucher-pin"));
    expect(within(screen.getByTestId("club-voucher-sheet")).getAllByTestId("club-voucher-ticket")).toHaveLength(2);
  });
  it("lists the store with what each reward costs and what is still missing", () => {
    noNetwork();
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="rewards" />);
    fireEvent.click(screen.getByRole("tab", { name: "المتجر" }));
    const rows = screen.getAllByTestId("club-store-item");
    expect(rows).toHaveLength(5);
    expect(rows[rows.length - 1]).toHaveTextContent("ناقصك");
    expect(screen.getAllByRole("button", { name: "اختار" }).length).toBe(4);
  });
  it("shows the wallet as one balance, ready vouchers and one main button", () => {
    noNetwork();
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="wallet" />);
    expect(screen.getByTestId("club-fun-wallet")).toHaveTextContent("خصم 20% على الحلاقة");
    expect(screen.getByRole("button", { name: "اصرف كوينزك" })).toBeInTheDocument();
  });
  it("draws the gem path with one stop per gem", () => {
    noNetwork();
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="memberships" />);
    expect(screen.getByTestId("club-tier-stop-4")).toHaveAttribute("data-reached", "true");
    expect(screen.getByTestId("club-tier-stop-5")).toHaveAttribute("data-reached", "false");
  });
  it("shows challenges as coming soon without inventing rules", () => {
    noNetwork();
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="challenges" />);
    expect(screen.getByTestId("club-fun-challenges")).toHaveTextContent("التحديات جاية قريب");
  });
  it("puts the website's own top bar on CUT CLUB", () => {
    noNetwork();
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="home" />);
    expect(document.querySelector("[data-global-mobile-nav]")).not.toBeNull();
  });
});

describe("CUT CLUB playful words and numbers", () => {
  it("never shows a bare zero for friends", () => {
    expect(friendsWord(0)).toBe("ولا صاحب");
    expect(friendsWord(1)).toBe("صاحب واحد");
    expect(friendsWord(2)).toBe("صاحبين");
    expect(friendsWord(5)).toBe("٥ أصحاب");
    expect(milestonePrize({ coins: 0, gems: 1, titleAr: "صانع شبكة" })).toBe("جوهرة ولقب «صانع شبكة»");
  });
  it("grows the plant from the last prize reached to the next one", () => {
    const t = DEMO.tree;
    expect(plantStage({ ...t, size: 0 }, 0)).toBe(0);
    expect(plantStage(t, 0)).toBe(3);
    expect(plantStage({ ...t, milestones: { ...t.milestones, next: null } }, 0)).toBe(4);
  });
  it("splits a prize into its big number and its service", () => {
    expect(prizeParts({ nameAr: "خصم 20% على الحلاقة", kind: "DISCOUNT_PERCENT", discountPercent: 20 })).toEqual({ big: "20%", service: "الحلاقة" });
    expect(prizeParts({ nameAr: "بروتين شعر قصير مجانًا", kind: "FREE_SERVICE", discountPercent: null })).toEqual({ big: "ببلاش", service: "بروتين شعر قصير" });
  });
  it("maps old links to the new tabs", () => {
    expect(tabFor("referrals")).toBe("home");
    expect(tabFor("wallet")).toBe("wallet");
    expect(tabFor("memberships")).toBe("memberships");
  });
  it("names a prize's rarity and weights the preview's draw", () => {
    expect(rarityOf({ kind: "FREE_SERVICE", discountPercent: null }).key).toBe("legendary");
    expect(rarityOf({ kind: "DISCOUNT_PERCENT", discountPercent: 50 }).key).toBe("rare");
    const prizes = DEMO.catalog.boxes![0].prizes;
    expect(demoDraw(prizes, 0)).toBe(0);
    expect(demoDraw(prizes, 0.999)).toBe(4);
  });
});

describe("CUT CLUB preview page", () => {
  it("is not found unless the preview switch is on", async () => {
    vi.stubEnv("CUT_CLUB_FUN_UI_PREVIEW", "");
    await expect(ClubFunPreviewPage({ searchParams: Promise.resolve({}) })).rejects.toThrow();
  });
  it("opens on the playful home with sample data when the preview switch is on", async () => {
    vi.stubEnv("CUT_CLUB_FUN_UI_PREVIEW", "true");
    noNetwork();
    render(await ClubFunPreviewPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText(/بيانات تجريبية/)).toBeInTheDocument();
    expect(screen.getByTestId("club-invite-card")).toBeInTheDocument();
  });
});
