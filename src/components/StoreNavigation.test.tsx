import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MainNav from "./MainNav";
import MobileMenuSheet from "./MobileMenuSheet";
import GlobalMobileNav from "./GlobalMobileNav";
import { AccountEntryProvider, type AccountEntry } from "@/context/AccountEntryContext";

const language = vi.hoisted(() => ({ lang: "ar", dir: "rtl", setLang: vi.fn() }));
vi.mock("@/context/LanguageContext", () => ({ useLanguage: () => language }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("./ClientProfileWidget", () => ({ default: () => null }));
vi.mock("@/context/MobileNavContext", () => ({ useMobileNavOptional: () => null }));
vi.mock("@/hooks/useMobileNavAppearance", () => ({ useMobileNavAppearance: () => ({ overlayTransparent: false, hasHeroOverlay: false }) }));

const withEntry = (entry: AccountEntry, ui: React.ReactElement) => render(<AccountEntryProvider value={entry}>{ui}</AccountEntryProvider>);

describe("CUT STORE link in the menus", () => {
  it("store off: no link to /store anywhere", () => {
    const { unmount } = withEntry({ single: true, signedIn: false, store: false }, <MainNav />);
    expect(document.querySelector('a[href="/store"]')).not.toBeInTheDocument();
    unmount();
    withEntry({ single: true, signedIn: false }, <MobileMenuSheet open onClose={vi.fn()} />);
    expect(screen.queryByTestId("menu-store-link")).not.toBeInTheDocument();
  });

  it("store on: «المتجر» in the top bar and in the phone menu", () => {
    const { unmount } = withEntry({ single: true, signedIn: false, store: true }, <MainNav />);
    expect(screen.getByRole("menuitem", { name: "المتجر" })).toHaveAttribute("href", "/store");
    unmount();
    withEntry({ single: true, signedIn: false, store: true }, <MobileMenuSheet open onClose={vi.fn()} />);
    expect(screen.getByTestId("menu-store-link")).toHaveAttribute("href", "/store");
    expect(screen.getByTestId("menu-store-link")).toHaveTextContent("المتجر");
  });

  it("phone top bar: the store button shows only when the store is on, with the cart count", () => {
    const { unmount } = withEntry({ single: true, signedIn: false, store: false }, <GlobalMobileNav />);
    expect(screen.queryByTestId("mobile-nav-store")).not.toBeInTheDocument();
    unmount();
    window.localStorage.setItem("cut-store-cart-v1", JSON.stringify([{ variantId: 1, qty: 2, slug: "a" }]));
    withEntry({ single: true, signedIn: false, store: true }, <GlobalMobileNav />);
    expect(screen.getByTestId("mobile-nav-store")).toHaveAttribute("href", "/store");
    expect(screen.getByTestId("mobile-nav-store")).toHaveAccessibleName("المتجر (2)");
    window.localStorage.clear();
  });
});
