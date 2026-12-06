"use client";

import { useEffect, useRef, useState } from "react";
import { shouldAvoidSpeculativeWork } from "@/lib/performance/deviceBudget";
import { playCampaignCelebrationSound } from "@/lib/campaignCelebrationSound";

export type CelebrationVariant = "particles" | "sweep" | "fragments";

export type IntroPhase = 0 | 1 | 2 | "done";

const VARIANTS: CelebrationVariant[] = ["particles", "sweep", "fragments"];

const INTRO_LINES = [
  "✦ A NEW CUT HAS ARRIVED",
  "CAMP CAESAR · NOW OPEN",
  "50% OFF YOUR FIRST VISIT · DISCOVER →",
] as const;

export { INTRO_LINES };

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}
/**
 * Runs on every full page load / refresh (root layout mount).
 * Safe under React Strict Mode — no sticky ref that blocks the second effect pass.
 */
export function useCampaignPageLoadCelebration(enabled = true) {
  const started = useRef(false);
  const [loadKey] = useState(
    () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
  const [active, setActive] = useState(false);
  const [variant, setVariant] = useState<CelebrationVariant>("particles");
  const [introPhase, setIntroPhase] = useState<IntroPhase>("done");
  const [loadCelebrationComplete, setLoadCelebrationComplete] = useState(false);

  const introActive = introPhase !== "done";

  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const schedule = (fn: () => void, ms: number) => {
      timers.push(setTimeout(fn, ms));
    };

    setActive(false);
    setIntroPhase("done");

    const skip = () => !enabled || started.current || prefersReducedMotion() || shouldAvoidSpeculativeWork();
    const start = () => {
      if (cancelled) return;
      if (skip()) {
        setLoadCelebrationComplete(true);
        return;
      }
      const startDelay = 200 + Math.random() * 200;
      schedule(() => {
        if (cancelled) return;
        if (skip()) {
          setLoadCelebrationComplete(true);
          return;
        }
        started.current = true;
        setVariant(VARIANTS[Math.floor(Math.random() * VARIANTS.length)]!);
        setActive(true);
        setIntroPhase(0);
        // Do not block navigation on optional sound or animation.
        playCampaignCelebrationSound();

        schedule(() => { if (!cancelled) setIntroPhase(1); }, 480);
        schedule(() => { if (!cancelled) setIntroPhase(2); }, 960);
        schedule(() => {
          if (cancelled) return;
          setActive(false);
          setIntroPhase("done");
          setLoadCelebrationComplete(true);
        }, 2200);
      }, startDelay);
    };

    if (skip()) setLoadCelebrationComplete(true);
    else if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", start);
      timers.forEach(clearTimeout);
    };
  }, [loadKey, enabled]);

  return {
    active: enabled && active,
    variant,
    introPhase: enabled ? introPhase : "done" as const,
    introActive: enabled && introActive,
    loadCelebrationComplete,
    loadKey,
  };
}
