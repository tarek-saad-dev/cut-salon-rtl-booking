// Wire format shared with Casher's booking marketing attribution v1.
export type MarketingTouch = {
  source: string;
  medium: string;
  campaign?: string;
  content?: string;
  landingPath: string;
  capturedAt: number;
};
export type BookingMarketingAttribution = { version: 1; firstTouch: MarketingTouch; lastTouch: MarketingTouch };

const key = 'cut.marketing-attribution.booking.v1';
const windowMs = 30 * 24 * 60 * 60 * 1000;
const sources = new Set(['google', 'bing', 'facebook', 'instagram', 'whatsapp', 'tiktok', 'youtube', 'email', 'referral', 'other']);
const media = new Set(['organic', 'cpc', 'paid', 'paid_social', 'social', 'referral', 'email', 'message', 'other']);
const campaigns = new Set(['gbp_gleem', 'gbp_camp_caesar']);
const contents = new Set(['booking_button']);
const paths = new Set([
  '/', '/book', '/prices', '/branches/gleem', '/branches/camp-caesar', '/services', '/services/hair-protein', '/groom',
  '/cut-club', '/offers/december', '/gleem', '/camp-caesar', '/en', '/en/prices', '/en/branches/gleem',
  '/en/branches/camp-caesar', '/en/services', '/en/services/hair-protein', '/en/groom',
  '/guides/barber-prices-alexandria', '/guides/groom-preparation-checklist', '/guides/low-mid-high-fade', '/guides/men-hair-protein',
]);

function approved(value: unknown, choices: Set<string>): string | undefined {
  if (typeof value !== 'string' || value.length > 64) return undefined;
  const code = value.trim().toLowerCase();
  return choices.has(code) ? code : undefined;
}

function approvedTouch(value: unknown, now: number): MarketingTouch | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const source = approved(row.source, sources), medium = approved(row.medium, media);
  const campaign = approved(row.campaign, campaigns), content = approved(row.content, contents);
  const { landingPath, capturedAt } = row;
  if (!source || !medium || typeof landingPath !== 'string' || !paths.has(landingPath) ||
    typeof capturedAt !== 'number' || !Number.isSafeInteger(capturedAt) || capturedAt > now || capturedAt < now - windowMs) return null;
  return { source, medium, landingPath, capturedAt, ...(campaign ? { campaign } : {}), ...(content ? { content } : {}) };
}

export function readMarketingTouch(search: string, pathname: string, now: number): MarketingTouch | null {
  if (search.length > 4096) return null;
  const params = new URLSearchParams(search);
  const fields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  if (fields.some((field) => params.getAll(field).length > 1)) return null;
  return approvedTouch({
    source: params.get('utm_source'), medium: params.get('utm_medium'),
    campaign: params.get('utm_campaign'), content: params.get('utm_content'),
    landingPath: pathname === '/' ? pathname : pathname.replace(/\/+$/, ''), capturedAt: now,
  }, now);
}

export function updateAttribution(
  raw: string | null, touch: MarketingTouch | null, now: number,
): BookingMarketingAttribution | null {
  let first: MarketingTouch | null = null;
  let last: MarketingTouch | null = null;
  if (raw && raw.length <= 1024) {
    try {
      const stored = JSON.parse(raw);
      if (stored?.version === 1) {
        first = approvedTouch(stored.firstTouch, now);
        last = approvedTouch(stored.lastTouch, now);
      }
    } catch { /* malformed client storage is not a booking error */ }
  }
  const next = approvedTouch(touch, now);
  const sameCampaign = next && last && next.source === last.source && next.medium === last.medium &&
    next.campaign === last.campaign && next.content === last.content;
  const lastTouch = sameCampaign ? last : next ?? last;
  if (!lastTouch) return null;
  const firstTouch = first && first.capturedAt <= lastTouch.capturedAt ? first : last ?? lastTouch;
  return { version: 1, firstTouch, lastTouch };
}

/** Default off. Enable only in an approved environment after privacy and release checks. */
export function captureUtm(): BookingMarketingAttribution | null {
  if (typeof window === 'undefined' || process.env.NEXT_PUBLIC_BOOKING_MARKETING_ATTRIBUTION_ENABLED !== 'true') return null;
  const now = Date.now();
  const touch = readMarketingTouch(window.location.search, window.location.pathname, now);
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(key); } catch { /* disabled browser storage */ }
  const attribution = updateAttribution(raw, touch, now);
  try {
    if (attribution) window.localStorage.setItem(key, JSON.stringify(attribution));
    else if (raw) window.localStorage.removeItem(key);
  } catch { /* booking remains available without stored attribution */ }
  return attribution;
}
