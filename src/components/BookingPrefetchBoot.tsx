"use client";

import { useEffect } from "react";
import { shouldAvoidSpeculativeWork } from "@/lib/performance/deviceBudget";

/** Optional warming must not compete with the first screen or the requested route. */
export default function BookingPrefetchBoot() {
  useEffect(() => {
    if (shouldAvoidSpeculativeWork()) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    let timer: number | undefined;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (cancelled || shouldAvoidSpeculativeWork()) return;
        void import("@/lib/bookingV2/prefetch").then(({ installGlobalBookingPrefetch }) => {
          if (!cancelled && !shouldAvoidSpeculativeWork()) cleanup = installGlobalBookingPrefetch();
        }).catch(() => { /* warming is optional */ });
      }, 1200);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      if (timer !== undefined) window.clearTimeout(timer);
      cleanup?.();
    };
  }, []);
  return null;
}
