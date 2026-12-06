import { describe, expect, it } from "vitest";
import { shouldAvoidSpeculativeWork } from "./deviceBudget";

describe("optional work budget", () => {
  it.each(["slow-2g", "2g", "3g"])("avoids prefetch on %s", effectiveType => {
    expect(shouldAvoidSpeculativeWork({ connection: { effectiveType } })).toBe(true);
  });
  it("honors Save-Data even on 4g", () => {
    expect(shouldAvoidSpeculativeWork({ connection: { effectiveType: "4g", saveData: true } })).toBe(true);
  });
  it("avoids speculation on low-memory devices", () => {
    expect(shouldAvoidSpeculativeWork({ deviceMemory: 2 })).toBe(true);
  });
  it("avoids speculation on low-core devices", () => {
    expect(shouldAvoidSpeculativeWork({ hardwareConcurrency: 2 })).toBe(true);
  });
  it("retains optional prefetch on capable devices", () => {
    expect(shouldAvoidSpeculativeWork({ connection: { effectiveType: "4g" }, deviceMemory: 4, hardwareConcurrency: 8 })).toBe(false);
  });
  it("does not assume constraints from missing or invalid hints", () => {
    expect(shouldAvoidSpeculativeWork({})).toBe(false);
    expect(shouldAvoidSpeculativeWork({ deviceMemory: 0, hardwareConcurrency: 0 })).toBe(false);
  });
});
