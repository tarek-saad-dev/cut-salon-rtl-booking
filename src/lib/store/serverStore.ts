import "server-only";
import { barberPicksResponse, storeDetailResponse, storeListResponse, type BarberPicks, type StoreProduct, type StoreProductDetail } from "./storeContract";

/**
 * Server-only reads of the cashier's CUT STORE API. The store exists on the website only while
 * CUT_STORE_ENABLED is "true" here AND on the cashier; otherwise every store page answers 404.
 * The shared website key never reaches the browser.
 */
export function storeEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.CUT_STORE_ENABLED === "true";
}

export class StoreUpstreamError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

function config() {
  const base = process.env.CUT_CLUB_CASHER_ORIGIN?.trim();
  const key = process.env.CUT_CLUB_BFF_SHARED_KEY;
  if (!base || !key || key.length < 32) throw new StoreUpstreamError(503, "STORE_NOT_CONFIGURED");
  const url = new URL(base);
  if (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && url.hostname === "localhost"))
    throw new StoreUpstreamError(503, "STORE_NOT_CONFIGURED");
  if (url.username || url.password || url.search || url.hash) throw new StoreUpstreamError(503, "STORE_NOT_CONFIGURED");
  return { origin: url.origin, key };
}

export async function casherStoreRequest(path: string, init: { method?: "GET" | "POST" | "DELETE"; body?: unknown } = {}): Promise<unknown> {
  if (!/^\/(picks|products(\/[a-z0-9-]{2,120})?|orders(\/[A-Za-z0-9_-]{43})?)$/.test(path)) throw new StoreUpstreamError(400, "BAD_PATH");
  const { origin, key } = config();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(`${origin}/api/public/store${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json", ...(init.body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store", redirect: "error", signal: controller.signal,
    });
    const raw = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok) throw new StoreUpstreamError(res.status, typeof raw?.code === "string" ? raw.code : "STORE_UNAVAILABLE");
    return raw;
  } finally { clearTimeout(timer); }
}

export async function loadStoreProducts(): Promise<StoreProduct[] | null> {
  if (!storeEnabled()) return null;
  const parsed = storeListResponse.safeParse(await casherStoreRequest("/products"));
  if (!parsed.success) throw new StoreUpstreamError(502, "UPSTREAM_INVALID");
  return parsed.data.products;
}

export async function loadStoreProduct(slug: string): Promise<StoreProductDetail | null> {
  if (!storeEnabled()) return null;
  try {
    const parsed = storeDetailResponse.safeParse(await casherStoreRequest(`/products/${slug}`));
    if (!parsed.success) throw new StoreUpstreamError(502, "UPSTREAM_INVALID");
    return parsed.data.product;
  } catch (e) {
    if (e instanceof StoreUpstreamError && e.status === 404) return null;
    throw e;
  }
}

/** Barbers' picks for the store home. Never fails the page: anything wrong reads as no picks. */
export async function loadBarberPicks(): Promise<BarberPicks> {
  if (!storeEnabled()) return [];
  try {
    const parsed = barberPicksResponse.safeParse(await casherStoreRequest("/picks"));
    return parsed.success ? parsed.data.barbers : [];
  } catch { return []; }
}
