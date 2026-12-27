import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MainNav from "./MainNav";
import MobileMenuSheet from "./MobileMenuSheet";
import { AccountEntryProvider, type AccountEntry } from "@/context/AccountEntryContext";

const language = vi.hoisted(() => ({ lang: "ar", dir: "rtl", setLang: vi.fn() }));
vi.mock("@/context/LanguageContext", () => ({ useLanguage: () => language }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("./ClientProfileWidget", () => ({ default: () => <a href="/client" data-testid="old-account-widget">حسابي</a> }));

const withEntry = (entry: AccountEntry, ui: React.ReactElement) => render(<AccountEntryProvider value={entry}>{ui}</AccountEntryProvider>);

describe("one account (CUT CLUB)", () => {
  it("switch off: the site keeps «حسابي» as before", () => {
    withEntry({ single: false, signedIn: false }, <MainNav />);
    expect(screen.getByRole("menuitem", { name: "حسابي" })).toHaveAttribute("href", "/client");
    expect(screen.getByTestId("old-account-widget")).toBeInTheDocument();
    expect(screen.queryByTestId("club-account-button")).not.toBeInTheDocument();
  });

  it("switch on, signed out: no «حسابي», one sign-in button that opens CUT CLUB", () => {
    withEntry({ single: true, signedIn: false }, <MainNav />);
    expect(screen.queryByRole("menuitem", { name: "حسابي" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("old-account-widget")).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/client"]')).not.toBeInTheDocument();
    const button = screen.getByTestId("club-account-button");
    expect(button).toHaveAttribute("href", "/club");
    expect(button).toHaveTextContent("دخول");
  });

  it("switch on, signed in: the button reads «محفظتي» and still opens CUT CLUB", () => {
    withEntry({ single: true, signedIn: true }, <MainNav />);
    const button = screen.getByTestId("club-account-button");
    expect(button).toHaveAttribute("href", "/club");
    expect(button).toHaveTextContent("محفظتي");
  });

  it("phone menu, switch on: no link to /client; the CUT CLUB card is the one way in («دخول» signed out, «محفظتي» signed in)", () => {
    const { unmount } = withEntry({ single: true, signedIn: false }, <MobileMenuSheet open onClose={vi.fn()} />);
    expect(document.querySelector('a[href="/client"]')).not.toBeInTheDocument();
    expect(screen.queryByTestId("menu-account-link")).not.toBeInTheDocument();
    expect(screen.getByTestId("menu-club-card")).toHaveAttribute("href", "/club");
    expect(screen.getByTestId("menu-club-card")).toHaveTextContent("دخول");
    unmount();
    withEntry({ single: true, signedIn: true }, <MobileMenuSheet open onClose={vi.fn()} />);
    expect(screen.queryByTestId("menu-account-link")).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/client"]')).not.toBeInTheDocument();
    expect(document.querySelectorAll('a[href="/club"]').length).toBe(1);
    expect(screen.getByTestId("menu-club-card")).toHaveTextContent("محفظتي");
  });

  it("phone menu, switch off: «حسابي» stays", () => {
    withEntry({ single: false, signedIn: false }, <MobileMenuSheet open onClose={vi.fn()} />);
    expect(screen.getByTestId("menu-account-link")).toHaveAttribute("href", "/client");
  });
});
