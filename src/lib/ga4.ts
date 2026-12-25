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
