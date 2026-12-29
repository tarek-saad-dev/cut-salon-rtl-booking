"use client";
import { useEffect } from "react";
import { CREW_INVITE_KEY } from "./UniversityCrew";

/** Keeps a ?crew=CODE invite for 7 days, so it is still there after the friend signs in. Renders nothing. */
export default function CrewInviteKeeper() {
  useEffect(() => {
    const code = (new URLSearchParams(window.location.search).get("crew") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!/^[A-Z2-9]{6}$/.test(code)) return;
    try { window.localStorage.setItem(CREW_INVITE_KEY, JSON.stringify({ code, at: Date.now() })); } catch { /* private mode */ }
  }, []);
  return null;
}
