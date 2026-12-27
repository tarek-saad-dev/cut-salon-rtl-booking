import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup, fireEvent, within } from "@testing-library/react";
import type { ReactNode } from "react";
import BookingServiceSelect from "@/components/BookingServiceSelect";
import { LanguageProvider } from "@/context/LanguageContext";
import type { BookingService } from "@/lib/booking-api";

function wrap(ui: ReactNode) {
  return <LanguageProvider>{ui}</LanguageProvider>;
}

function makeService(id: number, name: string): BookingService {
  return {
    id,
    name,
    nameAr: name,
    nameEn: name,
    price: 100,
    durationMinutes: 20,
    categoryName: "Skincare",
    isBookableOnline: true,
  };
}

describe("BookingServiceSelect keys", () => {
  beforeEach(() => {
    localStorage.setItem("cut-salon-lang", "en");
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("shows configured recommendations with accurate labels and retains ordinary selectable services", () => {
    const coreSelect=vi.fn();
    const toggle=vi.fn();
    const first={...makeService(20,"Deep SkinCare"),bookingRecommendationRank:1,price:250,durationMinutes:45};
    const second={...makeService(21,"Face Mask"),bookingRecommendationRank:2,price:120};
    const haircut={...makeService(1,"Hair Cut"),categoryName:"Hair Cut"};
    const advanced={...makeService(2,"Advanced Cut"),categoryName:"Hair Cut"};
    const hidden={...makeService(30,"Unavailable"),bookingRecommendationRank:1,isBookableOnline:false};
    const {container}=render(wrap(<BookingServiceSelect
      services={[haircut,advanced,second,first,hidden]}
      selectedIds={[]} onCoreSelect={coreSelect} onToggleService={toggle}
    />));
    const section=container.querySelector("[data-most-popular]") as HTMLElement;
    expect(section).not.toBeNull();
    expect(within(section).getByText("Featured services")).toBeTruthy();
    const cards=Array.from(section.querySelectorAll('[data-service-card="popular"]'));
    expect(cards.map(card=>card.querySelector('h4')?.textContent)).toEqual(["Deep SkinCare","Face Mask"]);
    expect(cards.every(card=>card.textContent?.includes("Recommended"))).toBe(true);
    expect(section.textContent).not.toContain("Most requested");
    const all=container.querySelector("[data-all-services]") as HTMLElement;
    fireEvent.change(within(all).getByRole("searchbox"),{target:{value:"Hair Cut"}});
    const normal=Array.from(all.querySelectorAll(\'[data-service-card="compact"]\')).find(el=>el.querySelector("h4")?.textContent==="Hair Cut");
    expect(normal).toBeTruthy();
    fireEvent.click(normal!);
    expect(coreSelect).toHaveBeenCalledWith(1);
  });

  it("renders overlapping other/addon services without duplicate-key warning", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const shared = makeService(11, "Deep SkinCare");
    const hairCut = makeService(1, "Hair Cut");

    render(
      wrap(
        <BookingServiceSelect
          services={[hairCut, shared, makeService(12, "Basic Skin Care")]}
          selectedIds={[1]}
          onToggleService={() => {}}
          onCoreSelect={() => {}}
        />,
      ),
    );

    const duplicateKeyLogs = spy.mock.calls.filter((args) =>
      args.some((a) => String(a ?? "").includes("same key") || String(a ?? "").includes("unique")),
    );
    expect(
      duplicateKeyLogs.map((c) => c.map((x) => String(x).slice(0, 180)).join(" || ")),
    ).toEqual([]);
    spy.mockRestore();
  });
});
