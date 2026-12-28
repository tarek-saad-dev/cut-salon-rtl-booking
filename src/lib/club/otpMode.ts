"use client";
import { useEffect, useState } from "react";

/** Starts true (code required) and turns false only when the site says the WhatsApp code is paused. */
let cached: Promise<boolean> | null = null;
export function readClubOtpRequired(): Promise<boolean> {
  cached ??= (async () => {
    try {
      const r = await fetch("/api/club/auth/mode", { credentials: "same-origin", cache: "no-store" });
      const d = (await r.json()) as { otpRequired?: unknown } | null;
      return d?.otpRequired !== false;
    } catch { return true; }
  })();
  return cached;
}
export function useClubOtpRequired(): boolean {
  const [required, setRequired] = useState(true);
  useEffect(() => {
    let live = true;
    void readClubOtpRequired().then((v) => { if (live) setRequired(v); });
    return () => { live = false; };
  }, []);
  return required;
}
