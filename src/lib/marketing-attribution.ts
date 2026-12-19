/** Isolated v1 contract preparation. Callers must supply consent, time and storage. */
const KEY = 'cut.marketing-attribution.v1';
const WINDOW = 30 * 24 * 60 * 60 * 1000;
const SKEW = 5 * 60 * 1000;
const MAX_INPUT = 4096;
const MAX_PAYLOAD = 1024;
const sources = ['google', 'bing', 'facebook', 'instagram', 'whatsapp', 'tiktok', 'youtube', 'email', 'direct', 'referral', 'other'] as const;
const media = ['organic', 'cpc', 'paid', 'paid_social', 'social', 'referral', 'email', 'message', 'none', 'other'] as const;
const campaigns = ['gbp_gleem', 'gbp_camp_caesar'] as const;
const contents = ['booking_button'] as const;
const paths = ['/', '/book', '/prices', '/branches/gleem', '/branches/camp-caesar', '/services', '/services/hair-protein', '/groom', '/cut-club', '/offers/december', '/gleem', '/camp-caesar', '/en', '/en/prices', '/en/branches/gleem', '/en/branches/camp-caesar', '/en/services', '/en/services/hair-protein', '/en/groom', '/guides/barber-prices-alexandria', '/guides/groom-preparation-checklist', '/guides/low-mid-high-fade', '/guides/men-hair-protein'] as const;
type Source = typeof sources[number];
type Medium = typeof media[number];
type Campaign = typeof campaigns[number];
type Content = typeof contents[number];
export type Touch = { source: Source; medium: Medium; campaign?: Campaign; content?: Content; landingPath: string; capturedAt: number };
export type Attribution = { version: 1; firstTouch: Touch; lastTouch: Touch };
export type StorageLike = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void };
type Consent = 'granted' | 'denied' | 'unknown';
type Parsed = { kind: 'invalid' } | { kind: 'direct' } | { kind: 'touch'; touch: Touch };
const includes = <T extends string>(list: readonly T[], value: unknown): value is T => typeof value === 'string' && (list as readonly string[]).includes(value);
const validTime = (time: unknown, now: number): time is number => typeof time === 'number' && Number.isSafeInteger(time) && time >= 0 && time <= now + SKEW && time >= now - WINDOW;

function plainData(value: unknown, allowed: readonly string[]): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  if (allowed.some(key => key in value && !Object.prototype.hasOwnProperty.call(value, key))) return false;
  return Reflect.ownKeys(value).every(key => {
    if (typeof key !== 'string' || !allowed.includes(key)) return false;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return !!descriptor && descriptor.enumerable === true && 'value' in descriptor;
  });
}

function validTouch(value: unknown, now: number): value is Touch {
  if (!plainData(value, ['source', 'medium', 'campaign', 'content', 'landingPath', 'capturedAt'])) return false;
  const t = value;
  return includes(sources, t.source) && includes(media, t.medium) &&
    ((t.source === 'direct') === (t.medium === 'none')) &&
    (t.campaign === undefined || includes(campaigns, t.campaign)) &&
    (t.content === undefined || includes(contents, t.content)) &&
    (t.source !== 'direct' || (t.campaign === undefined && t.content === undefined)) &&
    includes(paths, t.landingPath) && validTime(t.capturedAt, now);
}

export function parseTouch(query: string, path: string, now: number): Parsed {
  if (typeof query !== 'string' || query.length > MAX_INPUT || !includes(paths, path) || !validTime(now, now) || query.includes('#')) return { kind: 'invalid' };
  const params = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
  const known = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  const found = new Map<string, string>();
  for (const [key, value] of params) {
    if (!key.toLowerCase().startsWith('utm_')) continue;
    if (!known.includes(key) || found.has(key) || value.length > 64) return { kind: 'invalid' };
    found.set(key, value);
  }
  if (!found.size) return { kind: 'direct' };
  const source = found.get('utm_source'); const medium = found.get('utm_medium');
  const campaign = found.get('utm_campaign'); const content = found.get('utm_content');
  if (!includes(sources, source) || !includes(media, medium) || ((source === 'direct') !== (medium === 'none')) ||
      (campaign !== undefined && !includes(campaigns, campaign)) || (content !== undefined && !includes(contents, content))) return { kind: 'invalid' };
  const touch: Touch = { source, medium, landingPath: path, capturedAt: now };
  if (source !== 'direct') { if (campaign !== undefined) touch.campaign = campaign; if (content !== undefined) touch.content = content; }
  return { kind: 'touch', touch };
}

function read(storage: StorageLike | undefined, now: number): Attribution | null | 'future' {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw || raw.length > MAX_PAYLOAD) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const v = value as Record<string, unknown>;
    if (Object.keys(v).some(k => !['version', 'firstTouch', 'lastTouch'].includes(k)) || v.version !== 1) return null;
    const candidate = v.firstTouch as Record<string, unknown> | null;
    const lastCandidate = v.lastTouch as Record<string, unknown> | null;
    if (!candidate || typeof candidate !== 'object' || typeof candidate.capturedAt !== 'number' ||
        !lastCandidate || typeof lastCandidate !== 'object' || typeof lastCandidate.capturedAt !== 'number' ||
        !validTouch(candidate, candidate.capturedAt) || !validTouch(lastCandidate, lastCandidate.capturedAt)) return null;
    const first = candidate as Touch; const last = lastCandidate as Touch;
    if (first.capturedAt > last.capturedAt || (first.source !== 'direct' && last.source === 'direct')) return null;
    if (last.capturedAt > now + SKEW) return 'future';
    if (!validTime(last.capturedAt, now)) return null;
    if (!validTime(first.capturedAt, now)) return { version: 1, firstTouch: last, lastTouch: last };
    return { version: 1, firstTouch: first, lastTouch: last };
  } catch { return null; }
}

export function captureAttribution(options: { storage?: StorageLike; query: string; path: string; now: number; consent?: Consent }): Attribution | null {
  const { storage, query, path, now, consent = 'unknown' } = options;
  if (consent !== 'granted') {
    if (consent === 'denied') { try { storage?.removeItem(KEY); } catch { /* blocked storage */ } }
    return null;
  }
  const parsed = parseTouch(query, path, now);
  if (parsed.kind === 'invalid') return null;
  const existing = read(storage, now);
  if (existing === 'future') return null;
  const touch: Touch = parsed.kind === 'direct' ? { source: 'direct', medium: 'none', landingPath: path, capturedAt: now } : parsed.touch;
  const result: Attribution = existing ? { version: 1, firstTouch: existing.firstTouch, lastTouch: touch.source === 'direct' || touch.capturedAt < existing.lastTouch.capturedAt ? existing.lastTouch : touch } : { version: 1, firstTouch: touch, lastTouch: touch };
  // A backwards caller clock must never produce an invalid wire payload.
  if (result.firstTouch.capturedAt > result.lastTouch.capturedAt) return null;
  const serialized = JSON.stringify(result);
  if (serialized.length > MAX_PAYLOAD) return null;
  try { storage?.setItem(KEY, serialized); } catch { /* return the in-memory result */ }
  return result;
}

/** Create once per caller-owned attempt; the closure never receives an attempt identifier. */
export function snapshotAttribution(value: unknown, now: number): () => Attribution | null {
  let snapshot: string | null = null;
  try {
    if (!validTime(now, now) || !plainData(value, ['version', 'firstTouch', 'lastTouch'])) return () => null;
    const v = value;
    if (v.version !== 1 ||
        !validTouch(v.firstTouch, now) || !validTouch(v.lastTouch, now)) return () => null;
    const first = v.firstTouch; const last = v.lastTouch;
    if (first.capturedAt > last.capturedAt || (first.source !== 'direct' && last.source === 'direct')) return () => null;
    const copyTouch = (touch: Touch): Touch => ({
      source: touch.source, medium: touch.medium, landingPath: touch.landingPath, capturedAt: touch.capturedAt,
      ...(touch.campaign === undefined ? {} : { campaign: touch.campaign }),
      ...(touch.content === undefined ? {} : { content: touch.content }),
    });
    const safeFirst = copyTouch(first); const safeLast = copyTouch(last);
    if (!validTouch(safeFirst, now) || !validTouch(safeLast, now) || safeFirst.capturedAt > safeLast.capturedAt ||
        (safeFirst.source !== 'direct' && safeLast.source === 'direct')) return () => null;
    const serialized = JSON.stringify({ version: 1, firstTouch: safeFirst, lastTouch: safeLast });
    if (serialized.length <= MAX_PAYLOAD) snapshot = serialized;
  } catch { /* malformed runtime input */ }
  return () => snapshot === null ? null : JSON.parse(snapshot) as Attribution;
}
