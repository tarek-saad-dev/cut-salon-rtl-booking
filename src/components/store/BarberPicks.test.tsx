import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import BarberPicks from "./BarberPicks";

const product = { productId: 1, slug: "matte-clay", titleAr: "كلاي مطفي", titleEn: null, subtitleAr: null, subtitleEn: null, brand: "Lord", categoryKey: "styling",
  holdLevel: null, shineLevel: null, washEase: null, finishKey: null, hairTypes: [], imageUrl: null, inStock: true, fromPrice: 300,
  variants: [{ variantId: 11, proId: 101, sizeLabelAr: null, sizeLabelEn: null, sizeMl: null, price: 300, compareAtPrice: null, pricePer100Ml: null,
    isDefault: true, maxPerOrder: 5, availableByBranch: { "1": 2 }, availableTotal: 2 }] };

describe("«ترشيحات الحلاقين»", () => {
  it("shows each barber's picks with the note, and nothing without picks", () => {
    const { unmount } = render(<BarberPicks lang="ar" hrefPattern="/store/{slug}" barbers={[{ empId: 31, name: "أحمد", picks: [{ product, noteAr: "لشعر قصير" }] }]} />);
    expect(screen.getByText("بيرشحهم أحمد")).toBeInTheDocument();
    expect(screen.getByText("«لشعر قصير»")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /كلاي مطفي/ })).toHaveAttribute("href", "/store/matte-clay");
    unmount();
    const { container } = render(<BarberPicks lang="ar" hrefPattern="/store/{slug}" barbers={[{ empId: 31, name: "أحمد", picks: [] }]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
