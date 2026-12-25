import { describe, expect, it } from "vitest";
import { tidySlotsToGrid } from "./tidySlots";

const s = (time: string, dayOffset = 0) => ({ time, available: true, dayOffset });

describe("tidySlotsToGrid", () => {
  it("keeps one start per quarter hour, preferring the on-grid time", () => {
    const out = tidySlotsToGrid([s("16:00"), s("16:10"), s("16:15"), s("16:25"), s("16:30"), s("16:40")]);
    expect(out.map((x) => x.time)).toEqual(["16:00", "16:15", "16:30"]);
  });

  it("keeps an off-grid start when it is the only one in its window", () => {
    const out = tidySlotsToGrid([s("00:10", 1), s("00:25", 1), s("00:40", 1)]);
    expect(out.map((x) => x.time)).toEqual(["00:10", "00:25", "00:40"]);
  });

  it("always keeps the selected slot", () => {
    const out = tidySlotsToGrid([s("16:00"), s("16:10")], 15, (x) => x.time === "16:10");
    expect(out.map((x) => x.time)).toEqual(["16:10"]);
  });

  it("does not merge the same clock time on different days", () => {
    const out = tidySlotsToGrid([s("01:00", 0), s("01:00", 1)]);
    expect(out).toHaveLength(2);
  });
});
