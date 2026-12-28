"use client";
import { useEffect, useState } from "react";

/** Starts true (code required) and turns false only when the site says the WhatsApp code is paused. */
let cached: Promise<boolean> | null = null;
export function readClubOtpRequired(): Promise<boolean> {
  cached ??= fetch("/api/club/auth/mode", { credentials: "same-origin", cache: "no-store" })
    .then((r) => r.json())
    .then((d: { otpRequired?: unknown }) => d?.otpRequired !== false)
    .catch(() => true);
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
