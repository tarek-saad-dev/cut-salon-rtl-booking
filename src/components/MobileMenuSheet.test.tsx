import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MobileMenuSheet from "./MobileMenuSheet";

const language = vi.hoisted(() => ({ lang: "ar" as "ar" | "en", dir: "rtl" as "rtl" | "ltr", setLang: vi.fn() }));
const route = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("@/context/LanguageContext", () => ({ useLanguage: () => language }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname, useRouter: () => ({ push: vi.fn() }) }));

describe("phone menu", () => {
  it("has one booking button, no home-page section marked as current, and the CUT CLUB card", () => {
    language.lang = "ar"; language.dir = "rtl"; route.pathname = "/";
    render(<MobileMenuSheet open onClose={vi.fn()} />);
    expect(screen.getAllByRole("link", { name: /احجز الآن/ })).toHaveLength(1);
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
    expect(screen.getByTestId("menu-club-card")).toHaveAttribute("href", "/club");
    expect(screen.getByRole("link", { name: "الخدمات" })).toHaveAttribute("href", "/#services");
    expect(screen.getByRole("link", { name: "الأسعار" })).toHaveAttribute("href", "/prices");
  });

  it("in English, public pages use their English addresses and the language pill links back to Arabic", () => {
    language.lang = "en"; language.dir = "ltr"; route.pathname = "/en/prices";
    render(<MobileMenuSheet open onClose={vi.fn()} />);
    expect(screen.getByRole("link", { name: "Prices" })).toHaveAttribute("href", "/en/prices");
    expect(screen.getByRole("link", { name: "Prices" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Services" })).toHaveAttribute("href", "/en#services");
    expect(screen.getByRole("link", { name: "Groom" })).toHaveAttribute("href", "/en/groom");
    expect(screen.getByRole("link", { name: "العربية" })).toHaveAttribute("href", "/prices");
    expect(screen.getAllByRole("link", { name: /Book Now/ })).toHaveLength(1);
  });
});
