"use client";
/**
 * CUT CLUB sounds: a scissors snip for taps and a small shop-door bell for wins, all made in the
 * browser with Web Audio (no sound files, nothing to download).
 *
 * Rules:
 * - Nothing plays on page load. The audio is unlocked by the visitor's first tap and plays only after it.
 * - Each part of the site is switched on the server (<html data-cut-sounds="club booking">, set from
 *   CUT_CLUB_SOUNDS_ENABLED and BOOKING_CONFIRM_SOUND_ENABLED). A part that is off never makes a sound.
 * - The visitor's own mute and vibration choices are kept on the device.
 * - navigator.audioSession "ambient" (Safari 17+): the iPhone silent switch mutes it and music keeps playing.
 * - Vibration only where the browser offers navigator.vibrate (Android); iPhone has none for websites.
 */
import { useSyncExternalStore } from "react";

export type CutSoundScope = "club" | "booking";
export type CutSound =
  | "tap" | "snip" | "copy" | "on" | "err" | "coin" | "gem" | "tier" | "buy" | "friend" | "tree"
  | "shake" | "reveal-common" | "reveal-rare" | "reveal-legendary";

const SOUND_KEY = "cutclub-sound";
const HAPTIC_KEY = "cutclub-haptic";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
function readPref(key: string): boolean {
  try { return window.localStorage.getItem(key) !== "0"; } catch { return true; }
}
function writePref(key: string, on: boolean) {
  try { window.localStorage.setItem(key, on ? "1" : "0"); } catch { /* private mode: the choice lasts this visit */ }
  memory[key] = on;
  emit();
}
const memory: Record<string, boolean> = {};
const pref = (key: string) => (key in memory ? memory[key] : (memory[key] = readPref(key)));

/** Whether the server switched this part of the site's sounds on. */
export function soundScopeEnabled(scope: CutSoundScope): boolean {
  if (typeof document === "undefined") return false;
  return (document.documentElement.dataset.cutSounds ?? "").split(/\s+/).includes(scope);
}
export const canVibrate = () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

export function soundOn(): boolean { return typeof window !== "undefined" && pref(SOUND_KEY); }
export function hapticOn(): boolean { return typeof window !== "undefined" && pref(HAPTIC_KEY); }
export function setSoundOn(on: boolean) { writePref(SOUND_KEY, on); if (on) playCutSound("on", "club"); }
export function setHapticOn(on: boolean) { writePref(HAPTIC_KEY, on); if (on) vibrate([12]); }

/** The visitor's sound and vibration choices, kept in step across every toggle on the page. */
export function useCutSoundPrefs(): { sound: boolean; haptic: boolean } {
  const sub = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
  const sound = useSyncExternalStore(sub, soundOn, () => true);
  const haptic = useSyncExternalStore(sub, hapticOn, () => true);
  return { sound, haptic };
}

// ---------- audio engine ----------
type Ctx = AudioContext;
let ctx: Ctx | null = null;
let out: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function init(): Ctx | null {
  if (typeof window === "undefined") return null;
  if (ctx) { if (ctx.state === "suspended") void ctx.resume().catch(() => undefined); return ctx; }
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
  } catch { /* older browsers */ }
  const AC = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch { return null; }
  const c = ctx;
  const master = c.createGain(); master.gain.value = 0.6;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp); comp.connect(c.destination);
  const len = Math.floor(c.sampleRate * 1.1), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  const rev = c.createConvolver(); rev.buffer = ir;
  const wet = c.createGain(); wet.gain.value = 0.22;
  out = c.createGain(); out.connect(master); out.connect(rev); rev.connect(wet); wet.connect(master);
  noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  return c;
}

function env(g: GainNode, t: number, peak: number, a: number, d: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
}
function bell(c: Ctx, f: number, t: number, d: number, g: number, ratio = 2, index = 1.2) {
  const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), a = c.createGain();
  car.frequency.value = f; mod.frequency.value = f * ratio;
  mg.gain.setValueAtTime(f * index, t); mg.gain.exponentialRampToValueAtTime(1, t + d);
  mod.connect(mg); mg.connect(car.frequency); env(a, t, g, 0.004, d); car.connect(a); a.connect(out!);
  car.start(t); mod.start(t); car.stop(t + d + 0.05); mod.stop(t + d + 0.05);
}
function tone(c: Ctx, f: number, t: number, d: number, o: { type?: OscillatorType; g?: number; a?: number; to?: number; lp?: number } = {}) {
  const osc = c.createOscillator(), e = c.createGain();
  osc.type = o.type ?? "sine"; osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
  env(e, t, o.g ?? 0.2, o.a ?? 0.005, d);
  if (o.lp) { const fl = c.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = o.lp; osc.connect(fl); fl.connect(e); } else osc.connect(e);
  e.connect(out!); osc.start(t); osc.stop(t + d + 0.05);
}
function noise(c: Ctx, t: number, d: number, o: { type?: BiquadFilterType; f?: number; q?: number; g?: number; a?: number; to?: number } = {}) {
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), e = c.createGain();
  s.buffer = noiseBuf; s.loop = true; fl.type = o.type ?? "bandpass"; fl.frequency.setValueAtTime(o.f ?? 3000, t); fl.Q.value = o.q ?? 1;
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + d);
  env(e, t, o.g ?? 0.2, o.a ?? 0.002, d); s.connect(fl); fl.connect(e); e.connect(out!);
  s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
}
const N = { D4: 293.66, A4: 440, F4: 349.23, D5: 587.33, Fs5: 739.99, A5: 880, Cs6: 1108.73, D6: 1174.66, E6: 1318.51, Fs6: 1479.98, A6: 1760, D7: 2349.32, Fs7: 2959.96 };
const pop = (c: Ctx, t: number, f = 420, g = 0.18) => tone(c, f, t, 0.08, { g, to: f * 2.1 });
const shimmer = (c: Ctx, t: number, d: number, g = 0.035) => noise(c, t, d, { type: "highpass", f: 7500, q: 0.7, g, a: d * 0.4 });
const snip = (c: Ctx, t: number, g = 0.16) => { noise(c, t, 0.012, { f: 5200, q: 6, g }); noise(c, t + 0.04, 0.014, { f: 4300, q: 6, g: g * 0.9 }); tone(c, 6400, t + 0.04, 0.03, { g: g * 0.12 }); };
const coin = (c: Ctx, t: number) => { bell(c, N.A6, t, 0.25, 0.15, 3.01, 0.8); bell(c, N.D7, t + 0.07, 0.4, 0.15, 3.01, 0.8); };
const open = (c: Ctx, t: number) => { noise(c, t, 0.32, { f: 500, to: 3600, q: 1.3, g: 0.16, a: 0.12 }); pop(c, t + 0.3, 520, 0.2); };

const SYNTH: Record<CutSound, (c: Ctx, t: number) => void> = {
  tap: (c, t) => { noise(c, t, 0.012, { f: 5600, q: 4, g: 0.13 }); tone(c, 1800, t, 0.03, { g: 0.03, to: 2400 }); },
  snip: (c, t) => snip(c, t, 0.12),
  copy: (c, t) => { snip(c, t); pop(c, t + 0.09, 700, 0.14); },
  on: (c, t) => bell(c, N.A6, t, 0.32, 0.1, 2, 0.6),
  err: (c, t) => { tone(c, N.A4, t, 0.15, { type: "triangle", g: 0.14, lp: 1400 }); tone(c, N.F4, t + 0.14, 0.22, { type: "triangle", g: 0.14, lp: 1200 }); },
  coin,
  gem: (c, t) => { [N.D6, N.Fs6, N.A6, N.D7].forEach((f, i) => bell(c, f, t + i * 0.055, 0.55, 0.1, 4, 0.35)); tone(c, N.D7 * 2, t + 0.22, 0.5, { g: 0.025 }); shimmer(c, t, 0.5); },
  tier: (c, t) => {
    [N.D4, N.A4, N.D5, N.Fs5].forEach(f => tone(c, f, t, 0.75, { type: "sawtooth", g: 0.035, a: 0.09, lp: 1700 }));
    [N.D6, N.A6, N.D7].forEach((f, i) => bell(c, f, t + 0.32 + i * 0.06, 1, 0.11, 2, 1)); shimmer(c, t + 0.3, 0.8, 0.04);
  },
  buy: (c, t) => {
    tone(c, 150, t, 0.13, { g: 0.35, to: 55 }); noise(c, t, 0.05, { type: "lowpass", f: 700, g: 0.14 });
    noise(c, t + 0.13, 0.05, { type: "highpass", f: 5000, g: 0.07 }); bell(c, N.D7, t + 0.15, 0.55, 0.13, 3.5, 1.2); bell(c, N.Fs7, t + 0.21, 0.65, 0.11, 3.5, 1.2);
  },
  friend: (c, t) => { bell(c, N.Fs6, t, 0.95, 0.15, 2, 1.1); bell(c, N.D6, t + 0.3, 1.15, 0.15, 2, 1.1); },
  tree: (c, t) => { pop(c, t, 420); pop(c, t + 0.11, 620); },
  shake: (c, t) => { for (let i = 0; i < 3; i++) { const x = t + i * 0.16; noise(c, x, 0.06, { f: 1800, q: 2, g: 0.17 }); tone(c, 200, x, 0.08, { type: "triangle", g: 0.18, to: 110 }); bell(c, 2600 + i * 200, x + 0.02, 0.06, 0.03, 3.01, 0.5); } },
  "reveal-common": (c, t) => { open(c, t); bell(c, N.A5, t + 0.36, 0.6, 0.13, 2, 0.9); bell(c, N.D6, t + 0.4, 0.6, 0.1, 2, 0.9); },
  "reveal-rare": (c, t) => { open(c, t); [N.A5, N.Cs6, N.E6].forEach((f, i) => bell(c, f, t + 0.36 + i * 0.07, 0.7, 0.12, 2, 0.9)); shimmer(c, t + 0.4, 0.5); },
  "reveal-legendary": (c, t) => {
    open(c, t); [N.D5, N.Fs5, N.A5, N.D6, N.Fs6, N.A6].forEach((f, i) => bell(c, f, t + 0.36 + i * 0.05, 0.7, 0.1, 2, 0.9));
    [N.D4, N.A4, N.D5, N.Fs5].forEach(f => tone(c, f, t + 0.66, 0.9, { type: "sawtooth", g: 0.03, a: 0.05, lp: 2000 }));
    [N.D6, N.A6, N.D7].forEach(f => bell(c, f, t + 0.68, 1.1, 0.09, 2, 1)); shimmer(c, t + 0.6, 1.1, 0.045);
  },
};
export const HAPTICS: Record<CutSound, number[]> = {
  tap: [8], snip: [6, 30, 6], copy: [10, 40, 10], on: [12], err: [40, 70, 40], coin: [12], gem: [15, 40, 15, 40, 30], tier: [20, 60, 20, 60, 60],
  buy: [35, 40, 20], friend: [15, 140, 15], tree: [10, 60, 10], shake: [15, 40, 15, 40, 15],
  "reveal-common": [25], "reveal-rare": [15, 40, 15, 40, 30], "reveal-legendary": [20, 50, 20, 50, 20, 50, 80],
};

function vibrate(pattern: number[]) {
  if (!canVibrate() || !hapticOn()) return;
  try { navigator.vibrate(pattern); } catch { /* not allowed here */ }
}

const lastPlayed: Partial<Record<CutSound, number>> = {};
/**
 * Plays one moment's sound (and its vibration) if that part of the site has sounds and the visitor
 * hasn't muted them. Never throws. The same sound is skipped if it played in the last 150 ms.
 */
export function playCutSound(name: CutSound, scope: CutSoundScope): void {
  if (typeof window === "undefined" || !soundScopeEnabled(scope)) return;
  const now = Date.now();
  if ((lastPlayed[name] ?? 0) > now - 150) return;
  lastPlayed[name] = now;
  vibrate(HAPTICS[name]);
  if (!soundOn()) return;
  try {
    const c = init();
    if (!c || !out) return;
    SYNTH[name](c, c.currentTime + 0.02);
  } catch { /* audio refused: the moment just stays silent */ }
}

let armed = false;
/**
 * Unlocks audio on the visitor's first tap, click or key press, so a sound that comes a moment
 * later (after a request returns) can play. Creates nothing until then; no sound is made.
 */
export function armCutSounds(scope: CutSoundScope): void {
  if (armed || typeof window === "undefined" || !soundScopeEnabled(scope)) return;
  armed = true;
  const unlock = () => {
    if (!soundOn()) return;
    try { init(); } catch { /* ignore */ }
  };
  for (const type of ["touchend", "click", "keydown"] as const) window.addEventListener(type, unlock, { capture: true, passive: true });
}

/** Test hook: forget the engine and remembered choices. */
export function __resetCutSoundsForTests() { ctx = null; out = null; noiseBuf = null; armed = false; for (const k of Object.keys(memory)) delete memory[k]; for (const k of Object.keys(lastPlayed)) delete lastPlayed[k as CutSound]; }

/** The door bell when a booking is confirmed, once per booking (a reload doesn't ring it again). */
export function ringBookingBellOnce(bookingKey: string): void {
  if (typeof window === "undefined" || !soundScopeEnabled("booking")) return;
  const key = "cut-bell-booking-" + bookingKey;
  try { if (window.sessionStorage.getItem(key)) return; window.sessionStorage.setItem(key, "1"); } catch { /* the bell still rings once per page */ }
  playCutSound("friend", "booking");
}
