import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", async (orig) => ({ ...(await orig<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }), usePathname: () => "/club" }));
vi.mock("@/components/MainNav", () => ({ default: () => <header data-main-nav="" /> }));
vi.mock("@/components/GlobalMobileNav", () => ({ default: () => <header data-global-mobile-nav="" /> }));
import CutClubExperience from "../CutClubExperience";
import { DEMO, DEMO_MEMBER } from "./demoData";
import * as sounds from "@/lib/sound/cutSounds";

afterEach(() => { vi.restoreAllMocks(); });

describe("every press in CUT CLUB has a sound", () => {
  it("tabs snip, other buttons tap", () => {
    const play = vi.spyOn(sounds, "playCutSound").mockImplementation(() => undefined);
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="home" />);
    const phoneNav = screen.getByRole("navigation", { name: "CUT CLUB الموبايل" });
    fireEvent.click(within(phoneNav).getByRole("button", { name: "المكافآت" }));
    expect(play).toHaveBeenLastCalledWith("snip", "club");
    const other = screen.getAllByRole("button").find(b => !b.closest("[data-club-nav]") && !b.closest("[data-no-tap]") && !(b as HTMLButtonElement).disabled && b.getAttribute("role") !== "tab");
    expect(other).toBeTruthy();
    fireEvent.click(other!);
    expect(play).toHaveBeenCalledWith("tap", "club");
  });
});
