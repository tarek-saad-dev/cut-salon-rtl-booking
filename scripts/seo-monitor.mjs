// Public GET-only health probe. No cookies, credentials, redirects, or third-party requests.
import { pathToFileURL } from "node:url";
const origin = "https://cutsaloon.com";
const pairs = ["/", "/prices", "/branches/gleem", "/branches/camp-caesar", "/services", "/services/hair-protein", "/groom"].map(ar => [ar, ar === "/" ? "/en" : "/en" + ar]);
export const requiredPaths = [...pairs.flat(), "/book", "/cut-club"];
const archivedPaths = ["/booking", "/offers/november-protein"];
const assets = ["/hero-1280.webp", "/hero-1672.webp", "/hero_vertical-480.webp", "/hero_vertical-941.webp"];
const budget = { html: 2_000_000, text: 100_000, image: 200_000 };
const urlFor = path => new URL(path, origin).href;
function canonical(value) {
  try {
    const url = new URL(value);
    if (url.origin !== origin || url.username || url.password || url.search || url.hash) return null;
    return url.href;
  } catch { return null; }
}
const tags = (html, name) => [...html.matchAll(new RegExp("<" + name + "\\b[^>]*>", "gi"))].map(m => {
  const attrs = Object.create(null);
  for (const a of m[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4];
  return attrs;
});
const hasNoindex = value => /(?:^|[\s,;])(?:noindex|none)(?:$|[\s,;])/i.test(value ?? "");
export function inspectPage(path, html, header = "") {
  const errors = [];
  const noindex = hasNoindex(header) || tags(html, "meta").some(m => /^(robots|googlebot|bingbot)$/i.test(m.name ?? "") && hasNoindex(m.content));
  if (archivedPaths.includes(path)) return noindex ? [] : ["missing noindex"];
  if (noindex) errors.push("unexpected noindex");
  const links = tags(html, "link");
  const canonicals = links.filter(l => (l.rel ?? "").toLowerCase() === "canonical");
  if (canonicals.length !== 1 || canonical(canonicals[0]?.href) !== urlFor(path)) errors.push("canonical mismatch");
  const pair = pairs.find(p => p.includes(path));
  if (pair) {
    for (const [lang, target] of [["ar-eg", pair[0]], ["en", pair[1]], ["x-default", pair[0]]]) {
      const matches = links.filter(l => l.rel === "alternate" && l.hreflang?.toLowerCase() === lang);
      if (matches.length !== 1 || canonical(matches[0]?.href) !== urlFor(target)) errors.push("hreflang " + lang + " mismatch");
    }
  }
  if (!/<h1\b[^>]*>/i.test(html)) errors.push("missing server H1");
  if (path !== "/cut-club") {
    const graphs = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].flatMap(m => {
      try { const v = JSON.parse(m[1]); return Array.isArray(v["@graph"]) ? v["@graph"] : []; } catch { return []; }
    });
    const node = graphs.find(v => v["@type"] === "WebPage");
    if (!node || canonical(node.url) !== urlFor(path)) errors.push("WebPage schema mismatch");
    for (const id of ["gleem", "camp-caesar"]) if (!graphs.some(v => v["@type"] === "HairSalon" && v["@id"] === origin + "/#" + id)) errors.push("missing HairSalon " + id);
  }
  return errors;
}
export function inspectSitemap(xml) {
  const raw = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(m => m[1]);
  const urls = new Set(raw.map(canonical));
  const errors = [];
  if (urls.has(null) || urls.size !== raw.length) errors.push("invalid or duplicate sitemap URLs");
  for (const p of requiredPaths) if (!urls.has(urlFor(p))) errors.push("missing sitemap " + p);
  for (const p of archivedPaths) if (urls.has(urlFor(p))) errors.push("noindex URL in sitemap " + p);
  for (const u of urls) if (u && /^\/(?:api|admin|client|booking|club|dev)(?:\/|$)|^\/book\//.test(new URL(u).pathname)) errors.push("private path in sitemap");
  // New public paths are not fetched until explicitly reviewed and added to the allowlist.
  return errors;
}
export function inspectDiscovery(text) {
  const allowed = new Set([...requiredPaths.map(urlFor), urlFor("/sitemap.xml")]);
  const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(m => canonical(m[1]));
  return links.length >= 10 && links.every(u => allowed.has(u)) && links.includes(urlFor("/en")) ? [] : ["discovery link mismatch"];
}
export function inspectRobots(text) {
  const errors = [];
  if (!/^Sitemap:\s*https:\/\/cutsaloon\.com\/sitemap\.xml\s*$/mi.test(text)) errors.push("missing sitemap declaration");
  const groups = text.split(/\r?\n\s*\r?\n/);
  for (const bot of ["Googlebot", "Bingbot", "OAI-SearchBot"]) {
    const group = groups.find(g => g.split(/\r?\n/).some(l => l.trim().toLowerCase() === ("User-agent: " + bot).toLowerCase()));
    if (!group || !/^Allow:\s*\/\s*$/mi.test(group) || /^Disallow:\s*\S/mi.test(group)) errors.push(bot + " crawl policy changed");
  }
  return errors;
}
async function boundedGet(path, kind) {
  const started = performance.now();
  const response = await fetch(urlFor(path), { method: "GET", redirect: "error", signal: AbortSignal.timeout(12000), headers: { "User-Agent": "CUT-Salon-SEO-Health/1.0", Accept: kind === "html" ? "text/html" : "*/*" } });
  if (response.status !== 200) { await response.body?.cancel(); throw new Error("HTTP " + response.status); }
  const type = response.headers.get("content-type") ?? "";
  if (kind === "html" && !type.includes("text/html") || kind === "image" && !type.includes("image/webp") || kind === "text" && !/text\/plain|(?:application|text)\/xml/.test(type)) { await response.body?.cancel(); throw new Error("unexpected content type"); }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("missing body");
  const chunks = []; let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > budget[kind]) { await reader.cancel(); throw new Error("body budget exceeded"); }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  const body = Buffer.concat(chunks);
  return { body, bytes: total, elapsed: Math.round(performance.now() - started), robots: response.headers.get("x-robots-tag") ?? "" };
}
export async function runMonitor(get = boundedGet) {
  const results = [];
  async function check(path, kind, inspect) {
    try {
      const result = await get(path, kind);
      const errors = inspect(result);
      results.push({ path, ok: errors.length === 0, errors, bytes: result.bytes, elapsed: result.elapsed });
    } catch { results.push({ path, ok: false, errors: ["request failed or exceeded safety budget"], bytes: null, elapsed: null }); }
  }
  await check("/sitemap.xml", "text", r => inspectSitemap(r.body.toString("utf8")));
  await check("/robots.txt", "text", r => inspectRobots(r.body.toString("utf8")));
  await check("/llms.txt", "text", r => inspectDiscovery(r.body.toString("utf8")));
  for (const path of [...requiredPaths, ...archivedPaths]) await check(path, "html", r => inspectPage(path, r.body.toString("utf8"), r.robots));
  for (const path of assets) await check(path, "image", r => r.bytes <= budget.image && r.body.subarray(0,4).toString() === "RIFF" && r.body.subarray(8,12).toString() === "WEBP" ? [] : ["invalid or oversized WebP"]);
  return results;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv.includes("--live-read-only")) { console.error("Explicit --live-read-only required"); process.exitCode = 1; }
  else {
    const results = await runMonitor();
    console.log("| Path | Result | Bytes | Total response ms | Findings |");
    console.log("| --- | --- | ---: | ---: | --- |");
    for (const r of results) console.log("| " + r.path + " | " + (r.ok ? "PASS" : "FAIL") + " | " + (r.bytes ?? "—") + " | " + (r.elapsed ?? "—") + " | " + r.errors.join("; ") + " |");
    console.log("\nResponse time includes network/body transfer; not Core Web Vitals or ranking evidence.");
    if (results.some(r => !r.ok)) process.exitCode = 1;
  }
}
