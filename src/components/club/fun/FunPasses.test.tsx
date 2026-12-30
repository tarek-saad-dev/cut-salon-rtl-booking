import { render, screen, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FunPasses } from "./FunPasses";
import { usePassesSummary } from "./usePasses";
import type { PassesView } from "@/lib/club/passesContract";

afterEach(() => vi.unstubAllGlobals());
const offer = { passProductId: 2, nameAr: "PASS شعر ودقن ×4", nameEn: null, price: 1000, value: 1200, saving: 200, validityDays: 120, branchName: null,
  items: [{ name: "شعر ودقن", qty: 4, isBonus: false, listPrice: 250 }, { name: "فوطة سخنة أو باردة", qty: 4, isBonus: true, listPrice: 50 }], requestId: null };
const view = (v: Partial<PassesView>): PassesView => ({ ok: true, enabled: true, canRequest: true, offers: [offer], mine: [], ...v });
function serve(first: PassesView, after?: PassesView) {
  const calls: { url: string; init?: RequestInit }[] = [];
  let reads = 0;
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url === "/api/club/passes") { reads++; return { ok: true, status: 200, json: async () => (reads > 1 && after ? after : first) }; }
    return { ok: true, status: 200, json: async () => ({ ok: true, requestId: 9, created: true }) };
  }));
  return calls;
}

describe("CUT PASS in CUT CLUB", () => {
  it("shows a card with its gift and saving, and asks before saving a request", async () => {
    const calls = serve(view({}), view({ offers: [{ ...offer, requestId: 9 }] }));
    render(<FunPasses />);
    expect(await screen.findByText("PASS شعر ودقن ×4")).toBeInTheDocument();
    expect(screen.getByText(/بتوفّر/)).toBeInTheDocument();
    expect(screen.getByText(/هدية: 4 × فوطة سخنة أو باردة/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("club-pass-ask"));
    expect(await screen.findByText(/مش هتدفع حاجة دلوقتي/)).toBeInTheDocument();
    expect(calls.some((c) => c.url === "/api/club/passes/requests")).toBe(false);
    fireEvent.click(screen.getByTestId("club-pass-confirm-yes"));
    expect(await screen.findByText(/طلبته، ادفعه في الفرع/)).toBeInTheDocument();
    const post = calls.find((c) => c.url === "/api/club/passes/requests");
    expect(post?.init).toMatchObject({ method: "POST", body: JSON.stringify({ passProductId: 2 }) });
  });

  it("shows the member's own card with visits and gifts left", async () => {
    serve(view({ mine: [{ nameAr: "PASS شعر ×4", status: "ACTIVE", expiresAt: "2027-04-28T00:00:00.000Z", boughtAt: "2026-12-29T00:00:00.000Z", visitsLeft: 3, visitsTotal: 4,
      lines: [{ name: "حلاقة شعر", isBonus: false, left: 3, total: 4 }, { name: "فوطة", isBonus: true, left: 2, total: 2 }] }] }));
    render(<FunPasses />);
    expect(await screen.findByText("كروتي")).toBeInTheDocument();
    expect(screen.getByText(/فاضل 3 من 4/)).toBeInTheDocument();
    const slots = screen.getAllByTestId("club-pass-slots")[0].querySelectorAll("[data-used]");
    expect(Array.from(slots).map((el) => el.getAttribute("data-used"))).toEqual(["1", "0", "0", "0"]);
    fireEvent.click(screen.getByTestId("club-pass-turn"));
    expect(screen.getByTestId("club-pass-turn")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("club-pass-back")).toHaveTextContent("-CUT-");
  });

  it("gives each monthly card its own look, with the saving as a percent", async () => {
    const names = ["PASS المظبوط", "PASS الدقن", "PASS الشعر", "PASS السكين كير", "PASS الكامل"];
    serve(view({ offers: names.map((nameAr, k) => ({ ...offer, passProductId: 10 + k, nameAr, price: 750, value: 1000, saving: 250, validityDays: 30,
      items: [{ name: "حلاقة شعر", qty: 2, isBonus: false, listPrice: 200 }] })) }));
    render(<FunPasses />);
    expect(await screen.findByText("المظبوط")).toBeInTheDocument();
    const themes = screen.getAllByTestId("club-pass-offer").map((el) => el.getAttribute("data-theme"));
    expect(themes).toEqual(["mazboot", "beard", "hair", "skin", "complete"]);
    expect(screen.getAllByText("وفّر 25%")).toHaveLength(5);
    expect(screen.getAllByText(/صالح شهر/)).toHaveLength(5);
  });

  it("a member not linked yet is told to ask the cashier, with no request button", async () => {
    serve(view({ canRequest: false }));
    render(<FunPasses />);
    expect(await screen.findByText(/اطلبه من الكاشير/)).toBeInTheDocument();
    expect(screen.queryByTestId("club-pass-ask")).toBeNull();
  });

  it("the home row says what matters most", () => {
    const t = (ar: string) => ar;
    expect(usePassesSummary(view({ enabled: false }), t)).toBeNull();
    expect(usePassesSummary(view({ offers: [{ ...offer, requestId: 4 }] }), t)).toBe("كارتك مستني تدفعه في الفرع");
  });
});
