"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { GA4_MEASUREMENT_ID } from "@/config/ga4";
import { isGa4Configured, trackGaPageView } from "@/lib/ga4";

/**
 * Internal pages that must never reach Google Analytics (owner decision: staff-only surfaces).
 * gtag.js is not loaded and no page_view is sent on these routes, including their sub-paths.
 */
const GA4_EXCLUDED_PREFIXES = ["/offers/december"] as const;

export function isGa4ExcludedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return GA4_EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * GA4 via the standard gtag snippet.
 *
 * The initial page_view is Google's own: `gtag('config', ...)` sends it with the default
 * `send_page_view` setting. We must not add a second one, so `trackGaPageView` runs only for
 * route changes after the first render. `page_changes` stays disabled in GA4 (the property's
 * "Page changes based on browser history events" setting), otherwise every history event would
 * add yet another page_view on top of ours.
 */
export function GoogleAnalytics() {
  const pathname = usePathname();
  const excluded = isGa4ExcludedPath(pathname);
  const initialPath = useRef<string | null>(null);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) return;
    if (excluded) {
      lastPath.current = null;
      return;
    }
    if (initialPath.current === null) {
      // First render: gtag's own page_view covers this route.
      initialPath.current = pathname;
      lastPath.current = pathname;
      return;
    }
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackGaPageView(pathname);
  }, [pathname, excluded]);

  if (!isGa4Configured() || excluded) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA4_MEASUREMENT_ID}');`}
      </Script>
    </>
  );
}
