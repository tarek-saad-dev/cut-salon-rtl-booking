/**
 * Booking source (utm) capture.
 *
 * The Google Business Profile links carry utm_source, utm_medium and
 * utm_campaign (plus utm_content when used). We capture them on the first
 * landing and keep them for 30 days in both localStorage and a first-party
 * cookie, so the source survives client-side navigation, legacy redirects and a
 * closed tab. On booking confirmation the stored values travel with the booking.
 */

export const UTM_COOKIE_NAME = "cut_utm";
export const UTM_STORAGE_KEY = "cut_utm_source";
export const UTM_MAX_AGE_DAYS = 30;

export interface UtmValues {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  content: string | null;
  capturedAt: string;
}

/** What the booking API receives. */
export interface UtmBookingFields {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  content: string | null;
}

const PARAM_MAP: Record<string, keyof UtmBookingFields> = {
  utm_source: "source",
  utm_medium: "medium",
  utm_campaign: "campaign",
  utm_content: "content",
};

const MAX_VALUE_LENGTH = 120;

function clean(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().slice(0, MAX_VALUE_LENGTH);
  return trimmed.length > 0 ? trimmed : null;
}

function isExpired(values: UtmValues, now = Date.now()): boolean {
  const captured = Date.parse(values.capturedAt);
  if (!Number.isFinite(captured)) return true;
  return now - captured > UTM_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
}

/** Reads the four utm parameters out of a query string. Null when none are present. */
export function readUtmFromSearch(search: string): UtmBookingFields | null {
  if (!search) return null;
  const params = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  const found: UtmBookingFields = {
    source: null,
    medium: null,
    campaign: null,
    content: null,
  };
  let any = false;
  for (const [param, field] of Object.entries(PARAM_MAP)) {
    const value = clean(params.get(param));
    if (value) {
      found[field] = value;
      any = true;
    }
  }
  return any ? found : null;
}

function writeCookie(values: UtmValues): void {
  if (typeof document === "undefined") return;
  const maxAge = UTM_MAX_AGE_DAYS * 24 * 60 * 60;
  const payload = encodeURIComponent(JSON.stringify(values));
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${UTM_COOKIE_NAME}=${payload}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

function readCookie(): UtmValues | null {
  if (typeof document === "undefined") return null;
  const prefix = `${UTM_COOKIE_NAME}=`;
  const raw = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw.slice(prefix.length))) as UtmValues;
    if (!parsed || typeof parsed !== "object" || !parsed.capturedAt) return null;
    return isExpired(parsed) ? null : parsed;
  } catch {
    return null;
  }
}

/**
 * Stores the utm values from the given query string (defaults to the current URL).
 * An inbound link always wins over what we already have.
 */
export function captureUtm(search?: string): UtmValues | null {
  if (typeof window === "undefined") return null;
  const fromUrl = readUtmFromSearch(search ?? window.location.search);
  if (!fromUrl) return getStoredUtm();

  const values: UtmValues = { ...fromUrl, capturedAt: new Date().toISOString() };
  try {
    window.localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(values));
  } catch {
    /* storage can be blocked (private mode); the cookie still carries it */
  }
  writeCookie(values);
  return values;
}

/** Stored values, cookie first, then localStorage. Null when nothing is stored or it expired. */
export function getStoredUtm(): UtmValues | null {
  if (typeof window === "undefined") return null;

  const fromCookie = readCookie();
  if (fromCookie) return fromCookie;

  try {
    const raw = window.localStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UtmValues;
    if (!parsed || typeof parsed !== "object" || !parsed.capturedAt) return null;
    return isExpired(parsed) ? null : parsed;
  } catch {
    return null;
  }
}

/** The fields to attach to a booking request, or null when the visit had no source. */
export function buildUtmBookingFields(): UtmBookingFields | null {
  const stored = getStoredUtm();
  if (!stored) return null;
  const fields: UtmBookingFields = {
    source: stored.source,
    medium: stored.medium,
    campaign: stored.campaign,
    content: stored.content,
  };
  return fields.source || fields.medium || fields.campaign || fields.content ? fields : null;
}
