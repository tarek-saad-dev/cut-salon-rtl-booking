import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LastVisitCard from "./LastVisitCard";

const product = (over: Record<string, unknown> = {}) => ({
  productId: 1, slug: "matte-clay", titleAr: "كلاي مطفي", titleEn: null, subtitleAr: null, subtitleEn: null, brand: "Lord", categoryKey: "styling",
  holdLevel: null, shineLevel: null, washEase: null, finishKey: null, hairTypes: [], imageUrl: null, inStock: true, fromPrice: 300,
  variants: [{ variantId: 11, proId: 101, sizeLabelAr: null, sizeLabelEn: null, sizeMl: null, price: 300, compareAtPrice: null, pricePer100Ml: null,
    isDefault: true, maxPerOrder: 5, availableByBranch: { "1": 2 }, availableTotal: 2 }], ...over,
});
const reply = (visit: unknown) => vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ ok: true, visit }) })));
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

describe("«آخر زيارة» in CUT CLUB", () => {
  it("shows the visit, the products used with add to cart, and the tip", async () => {
    reply({ visitDate: "2026-12-28", invId: 5001, branchName: "جليم", barberName: "أحمد", services: ["قص شعر"], products: [product()],
      usedNotInStore: [], tipAr: "كمية صغيرة على شعر ناشف", trials: [] });
    render(<LastVisitCard />);
    expect(await screen.findByTestId("club-last-visit")).toHaveTextContent("فرع جليم · مع أحمد");
    expect(screen.getByText("كمية صغيرة على شعر ناشف")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ضيف للسلة" }));
    expect(screen.getByRole("button", { name: /اتضاف/ })).toBeDisabled();
    expect(JSON.parse(localStorage.getItem("cut-store-cart-v1") ?? "[]")).toEqual([{ variantId: 11, qty: 1, slug: "matte-clay" }]);
    expect(screen.getByRole("link", { name: "روح للسلة" })).toHaveAttribute("href", "/store/cart");
  });

  it("shows nothing when the barber recorded nothing, or for a guest", async () => {
    reply({ visitDate: "2026-12-28", invId: 5001, branchName: "جليم", barberName: null, services: [], products: [], usedNotInStore: [], tipAr: null, trials: [] });
    const { container, unmount } = render(<LastVisitCard />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
    unmount();
    reply(null);
    const second = render(<LastVisitCard />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(second.container).toBeEmptyDOMElement();
  });

  it("a sold-out product reads «خلص» with no button", async () => {
    reply({ visitDate: "", invId: 5001, branchName: null, barberName: null, services: [], products: [product({ inStock: false })], usedNotInStore: [], tipAr: null, trials: [] });
    render(<LastVisitCard />);
    expect(await screen.findByText("خلص")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "ضيف للسلة" })).not.toBeInTheDocument();
  });
});
