import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
// This file runs with "reduce motion" on, so the reveal has no suspense delay and no confetti.
Object.defineProperty(window, "matchMedia", { writable: true, value: (query: string) => ({
  matches: query.includes("reduce"), media: query, onchange: null, addListener: () => {}, removeListener: () => {},
  addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => {} }) });
import CutClubExperience from "../CutClubExperience";
import { DEMO, DEMO_MEMBER } from "./demoData";

describe("CUT CLUB mystery box reveal in the playful look", () => {
  it("asks first, then reveals one of the listed prizes, in the preview without any request", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("no network in preview"));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    render(<CutClubExperience member={DEMO_MEMBER} demo={DEMO} funUi initialArea="rewards" />);
    fireEvent.click(await screen.findByRole("button", { name: /افتح بـ ٦٠ CC/ }));
    expect(screen.queryByTestId("club-box-reveal")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "افتح الصندوق" }));
    const dialog = await screen.findByTestId("club-box-reveal");
    expect(await screen.findByTestId("club-box-prize")).toHaveTextContent("بروتين شعر قصير مجانًا");
    expect(screen.getByTestId("club-box-rarity")).toHaveAttribute("data-rarity", "legendary");
    expect(dialog).toHaveAttribute("data-phase", "revealed");
    expect(screen.queryByTestId("club-confetti")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /افتح كمان/ }));
    expect(screen.getByRole("button", { name: "افتح الصندوق" })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
