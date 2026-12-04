import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DeferredUpcomingBookingsPopup from "./DeferredUpcomingBookingsPopup";

vi.mock("@/context/BranchContext", () => ({
  useBranch: () => ({ selectedBranch: null, branches: [], isLoadingBranches: false }),
}));
vi.mock("./HomeUpcomingBookingsPopup", () => ({
  default: () => <div data-testid="upcoming-popup" />,
}));

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); localStorage.clear(); });

describe("deferred homepage booking reminders", () => {
  it("does not mount the popup for a first-time visitor", () => {
    render(<DeferredUpcomingBookingsPopup />);
    expect(screen.queryByTestId("upcoming-popup")).toBeNull();
  });

  it.each(["", "  ", null, 123])("ignores invalid stored phone %s", (phone) => {
    localStorage.setItem("cut_client", JSON.stringify({ phone }));
    render(<DeferredUpcomingBookingsPopup />);
    expect(screen.queryByTestId("upcoming-popup")).toBeNull();
  });

  it("mounts the original popup for a returning visitor", async () => {
    localStorage.setItem("cut_client", JSON.stringify({ phone: "01000000000", name: "Fixture" }));
    render(<DeferredUpcomingBookingsPopup />);
    expect(await screen.findByTestId("upcoming-popup")).toBeTruthy();
  });
});
