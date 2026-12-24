import { GA4_MEASUREMENT_ID } from "@/config/ga4";

type GtagArgs = [command: string, ...params: unknown[]];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: GtagArgs) => void;
    __cutGa4Initialized?: boolean;
  }
}

export const GA4_SCRIPT_SRC = (id: string) => `https://www.googletagmanager.com/gtag/js?id=${id}`;

/** True only for a real measurement id (G-XXXXXXX), never the placeholder or an empty env value. */
export function isGa4Configured(id: string = GA4_MEASUREMENT_ID): boolean {
  return /^G-[A-Z0-9]{6,}$/.test(id);
}

/**
 * Loads gtag.js once and configures the property with automatic page views off, so the
 * single page_view per route is the one this module sends (no double counting).
 */
export function loadGa4(id: string = GA4_MEASUREMENT_ID): void {
  if (typeof window === "undefined" || !isGa4Configured(id)) return;

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: GtagArgs) {
      window.dataLayer!.push(args);
    };
  }

  if (window.__cutGa4Initialized) return;
  window.gtag("js", new Date());
  window.gtag("config", id, { send_page_view: false });
  window.__cutGa4Initialized = true;

  const script = document.createElement("script");
  script.async = true;
  script.src = GA4_SCRIPT_SRC(id);
  document.head.appendChild(script);
}

/** One page_view for the current route, including client-side navigations. */
export function trackGaPageView(path: string): void {
  if (typeof window === "undefined" || !isGa4Configured()) return;
  window.gtag?.("event", "page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}

export function trackGaEvent(event: string, params?: Record<string, unknown>): void {
  if (typeof window === "undefined" || !isGa4Configured()) return;
  window.gtag?.("event", event, params);
}
