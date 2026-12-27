import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { __resetCutSoundsForTests, armCutSounds, playCutSound, ringBookingBellOnce, setSoundOn, soundOn, soundScopeEnabled } from "./cutSounds";

/** A pretend AudioContext that counts the sounds started and rejects invalid ramps, like a browser. */
let started = 0;
let created = 0;
function param() {
  return {
    value: 0,
    setValueAtTime(v: number, t: number) { if (!Number.isFinite(v) || !Number.isFinite(t)) throw new Error("bad set"); },
    exponentialRampToValueAtTime(v: number, t: number) { if (!(v > 0) || !Number.isFinite(t)) throw new Error("bad ramp " + v); },
  };
}
function node() {
  return { connect() {}, start() { started++; }, stop() {}, frequency: param(), gain: param(), Q: param(), threshold: param(), ratio: param(), type: "", buffer: null, loop: false };
}
class FakeAudioContext {
  sampleRate = 8000; currentTime = 0; state = "running"; destination = {};
  constructor() { created++; }
  createGain() { return node(); } createOscillator() { return node(); } createBiquadFilter() { return node(); }
  createBufferSource() { return node(); } createConvolver() { return node(); } createDynamicsCompressor() { return node(); }
  createBuffer(_c: number, l: number) { return { getChannelData: () => new Float32Array(l) }; }
  resume() { return Promise.resolve(); }
}

beforeEach(() => {
  started = 0; created = 0;
  __resetCutSoundsForTests();
  window.localStorage.clear(); window.sessionStorage.clear();
  (window as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;
  document.documentElement.dataset.cutSounds = "club booking";
});
afterEach(() => { delete document.documentElement.dataset.cutSounds; vi.restoreAllMocks(); });

describe("CUT CLUB sounds", () => {
  it("plays every moment without an audio error", () => {
    const names = ["tap", "copy", "on", "err", "coin", "gem", "tier", "buy", "friend", "tree", "shake", "reveal-common", "reveal-rare", "reveal-legendary"] as const;
    for (const n of names) { const before = started; playCutSound(n, "club"); expect(started, n).toBeGreaterThan(before); }
  });
  it("stays silent where the server switched that part off", () => {
    document.documentElement.dataset.cutSounds = "booking";
    expect(soundScopeEnabled("club")).toBe(false);
    playCutSound("coin", "club");
    expect(started).toBe(0);
    expect(created).toBe(0);
  });
  it("stays silent once the visitor mutes it, and remembers that", () => {
    setSoundOn(false);
    expect(window.localStorage.getItem("cutclub-sound")).toBe("0");
    playCutSound("gem", "club");
    expect(started).toBe(0);
    __resetCutSoundsForTests();
    expect(soundOn()).toBe(false);
  });
  it("skips the same sound played twice in a row", () => {
    playCutSound("coin", "club");
    const once = started;
    playCutSound("coin", "club");
    expect(started).toBe(once);
  });
  it("creates no audio before the visitor's first tap", () => {
    armCutSounds("club");
    expect(created).toBe(0);
    window.dispatchEvent(new Event("click"));
    expect(created).toBe(1);
    expect(started).toBe(0);
  });
  it("rings the booking bell once per booking", () => {
    ringBookingBellOnce("BK-1");
    const once = started;
    expect(once).toBeGreaterThan(0);
    __resetCutSoundsForTests();
    (window as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;
    ringBookingBellOnce("BK-1");
    expect(started).toBe(once);
  });
  it("vibrates only when vibration is on", () => {
    const vib = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vib, configurable: true });
    playCutSound("buy", "club");
    expect(vib).toHaveBeenCalledWith([35, 40, 20]);
    window.localStorage.setItem("cutclub-haptic", "0"); __resetCutSoundsForTests();
    playCutSound("gem", "club");
    expect(vib).toHaveBeenCalledTimes(1);
  });
});
