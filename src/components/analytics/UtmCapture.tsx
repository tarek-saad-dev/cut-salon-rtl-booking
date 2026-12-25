"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureUtm } from "@/lib/utm";

/**
 * Keeps the booking source (utm) captured for 30 days.
 *
 * Runs on the first paint of every page and again on every route change, so a
 * visitor who lands on a Google Business Profile link keeps that source even if
 * they browse around before booking. Renders nothing.
 */
export function UtmCapture() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    captureUtm(window.location.search);
  }, [pathname]);

  return null;
}
