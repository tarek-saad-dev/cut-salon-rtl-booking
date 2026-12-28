import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BookFlowChrome } from "./BookFlowChrome";

const setBack = vi.hoisted(() => vi.fn());
const language = vi.hoisted(() => ({ lang: "ar" as "ar" | "en", dir: "rtl" as "rtl" | "ltr", setLang: vi.fn() }));
vi.mock("@/context/LanguageContext", () => ({ useLanguage: () => language }));
vi.mock("@/context/MobileNavContext", () => ({ useMobileNav: () => ({ setBack }) }));
vi.mock("@/context/AccountEntryContext", () => ({ CLUB_ACCOUNT_HREF: "/club", useAccountEntry: () => ({ single: false, signedIn: false }) }));
vi.mock("@/components/book/useBookCompactMode", () => ({ useBookCompactMode: () => {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe("booking navigation", () => {
  it.each(["ar", "en"] as const)("links to the homepage services section in %s", lang => {
    language.lang = lang;
    language.dir = lang === "ar" ? "rtl" : "ltr";
    render(<BookFlowChrome entryScroll={false}><div>Content</div></BookFlowChrome>);
    fireEvent.click(screen.getByRole("button", { name: lang === "ar" ? "فتح القائمة" : "Open menu" }));
    expect(screen.getByRole("link", { name: lang === "ar" ? "الخدمات" : "Services" })).toHaveAttribute("href", lang === "ar" ? "/#services" : "/en#services");
  });
});
