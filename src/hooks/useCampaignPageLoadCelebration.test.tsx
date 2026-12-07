import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCampaignPageLoadCelebration } from "./useCampaignPageLoadCelebration";

const hints = vi.hoisted(() => ({ constrained: false, reduced: false, play: vi.fn() }));
vi.mock("@/lib/performance/deviceBudget", () => ({ shouldAvoidSpeculativeWork: () => hints.constrained }));
vi.mock("@/lib/campaignCelebrationSound", () => ({ playCampaignCelebrationSound: hints.play }));

beforeEach(() => {
  vi.useFakeTimers();
  hints.constrained = false;
  hints.reduced = false;
  hints.play.mockClear();
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: hints.reduced })));
  vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("optional campaign decoration", () => {
  it("waits for window load, runs once, and finishes", () => {
    const { result, rerender, unmount } = renderHook(({ enabled }) => useCampaignPageLoadCelebration(enabled), { initialProps: { enabled: true } });
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.active).toBe(false);
    act(() => window.dispatchEvent(new Event("load")));
    act(() => vi.advanceTimersByTime(400));
    expect(result.current.active).toBe(true);
    expect(hints.play).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(2300));
    expect(result.current.active).toBe(false);
    expect(result.current.introPhase).toBe("done");
    rerender({ enabled: false });
    rerender({ enabled: true });
    act(() => window.dispatchEvent(new Event("load")));
    act(() => vi.advanceTimersByTime(5000));
    expect(hints.play).toHaveBeenCalledTimes(1);
    unmount();
  });
  it.each(["constrained", "reduced", "disabled"] as const)("skips %s without starting sound or visuals", mode => {
    hints.constrained = mode === "constrained";
    hints.reduced = mode === "reduced";
    const { result, unmount } = renderHook(() => useCampaignPageLoadCelebration(mode !== "disabled"));
    act(() => window.dispatchEvent(new Event("load")));
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.active).toBe(false);
    expect(result.current.introActive).toBe(false);
    expect(result.current.loadCelebrationComplete).toBe(true);
    expect(hints.play).not.toHaveBeenCalled();
    unmount();
  });
  it("cancels scheduled decoration when unmounted", () => {
    const { unmount } = renderHook(() => useCampaignPageLoadCelebration());
    act(() => window.dispatchEvent(new Event("load")));
    unmount();
    act(() => vi.advanceTimersByTime(5000));
    expect(hints.play).not.toHaveBeenCalled();
  });
});
