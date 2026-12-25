/**
 * Ask the image CDN for a right-sized, modern-format copy instead of the
 * original upload. Barber and service photos live on Cloudinary; the site has
 * Next image optimization switched off, so without this a 48px avatar can
 * download a multi-megabyte original on a phone.
 *
 * Cloudinary: inserts f_auto,q_auto (WebP/AVIF, tuned quality), a width at 2x
 * for sharp phone screens, and c_limit so it never upscales. Other hosts are
 * returned unchanged. Pure and safe: anything unexpected returns the input.
 */
export function optimizeImageUrl(url: string | null | undefined, cssWidth: number): string | null {
  const raw = url?.trim();
  if (!raw) return null;
  let u: URL;
  try { u = new URL(raw); } catch { return raw; }
  if (u.protocol !== "https:" || u.hostname !== "res.cloudinary.com") return raw;
  const marker = "/image/upload/";
  const at = u.pathname.indexOf(marker);
  if (at < 0) return raw;
  const rest = u.pathname.slice(at + marker.length);
  // Already transformed by someone (first segment holds commas or a known flag): leave as is.
  const first = rest.split("/")[0] ?? "";
  if (/(^|,)(f_|q_|w_|h_|c_|dpr_)/.test(first)) return raw;
  const w = Math.min(1600, Math.max(32, Math.round((Number.isFinite(cssWidth) ? cssWidth : 320) * 2)));
  u.pathname = u.pathname.slice(0, at + marker.length) + `f_auto,q_auto,c_limit,w_${w}/` + rest;
  return u.toString();
}
