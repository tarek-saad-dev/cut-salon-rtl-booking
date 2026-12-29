import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import CutMatch from "./CutMatch";
import ReadyKits from "./ReadyKits";
import { readCart } from "@/lib/store/storeCart";
import type { StoreProduct } from "@/lib/store/storeContract";

let n = 0;
const p = (slug: string, categoryKey: string, titleAr: string, price: number): StoreProduct => {
  n += 1;
  return { productId: n, slug, titleAr, titleEn: null, subtitleAr: null, subtitleEn: null, brand: null, categoryKey,
    holdLevel: null, shineLevel: null, washEase: null, finishKey: null, hairTypes: [], imageUrl: null, inStock: true, fromPrice: price,
    variants: [{ variantId: 100 + n, proId: 200 + n, sizeLabelAr: null, sizeLabelEn: null, sizeMl: null, price, compareAtPrice: null, pricePer100Ml: null,
      isDefault: true, maxPerOrder: 5, availableByBranch: { "1": 3 }, availableTotal: 3 }] };
};
const products = [
  p("blob-curly-cream", "styling", "كريم بلوب للكيرلي", 260), p("locken-hair-gel", "styling", "جل لوكن", 120),
  p("lord-horse-razor", "shaving", "ماكينة حلاقة لورد هورس", 250), p("lord-shaving-foam", "shaving", "فوم لورد", 200),
  p("lord-cool-after-shave-gel", "shaving", "جل بعد الحلاقة", 180),
];

beforeEach(() => window.localStorage.clear());

describe("CUT Match", () => {
  it("walks three questions to a short list", () => {
    render(<CutMatch products={products} lang="ar" hrefPattern="/store/{slug}" />);
    fireEvent.click(screen.getByTestId("cut-match-open"));
    expect(screen.queryByRole("button", { name: "دقني" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "تسريحة لشعري" }));
    fireEvent.click(screen.getByRole("button", { name: "شعري كيرلي" }));
    fireEvent.click(screen.getByRole("button", { name: "مش فارقة" }));
    expect(screen.getByText("دول اللي يناسبوا اختيارك")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /كريم بلوب للكيرلي/ })).toHaveAttribute("href", "/store/blob-curly-cream");
    expect(screen.queryByRole("link", { name: /جل لوكن/ })).toBeNull();
  });
});

describe("«مجموعات جاهزة»", () => {
  it("adds every item of the kit to the cart in one tap", () => {
    render(<ReadyKits products={products} lang="ar" hrefPattern="/store/{slug}" cartHref="/store/cart" cartEnabled />);
    expect(screen.getByText("طقم الحلاقة من لورد")).toBeInTheDocument();
    expect(screen.getByText("630 ج.م")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ضيف الكل للسلة" }));
    expect(readCart().map((l) => l.slug)).toEqual(["lord-horse-razor", "lord-shaving-foam", "lord-cool-after-shave-gel"]);
    expect(screen.getByRole("link", { name: "اتضافوا، روح للسلة" })).toHaveAttribute("href", "/store/cart");
  });
  it("shows no add button where the cart is off", () => {
    render(<ReadyKits products={products} lang="ar" hrefPattern="/store/{slug}" cartHref="/store/cart" cartEnabled={false} />);
    expect(screen.queryByRole("button", { name: "ضيف الكل للسلة" })).toBeNull();
  });
});
