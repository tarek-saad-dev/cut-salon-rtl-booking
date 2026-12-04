// Manual post-release command; dry-run by default. No dependencies, persistence or automatic submissions.
import { pathToFileURL } from "node:url";
const origin = "https://cutsaloon.com";
const endpoint = "https://api.indexnow.org/indexnow";

export function validatePaths(paths) {
  if (!paths.length || paths.length > 100) throw new Error("Supply 1–100 changed public paths");
  for (const path of paths) {
    if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(path)) throw new Error("Invalid canonical path");
    if (/^\/(?:api|admin|client|booking|club|dev|offers)(?:\/|$)/.test(path) || /^\/book\//.test(path)) throw new Error("Private or transactional path prohibited");
  }
  return [...new Set(paths)].map(path => new URL(path, origin).href);
}
export function sitemapUrls(xml) {
  return new Set([...xml.matchAll(/<loc>(https:\/\/cutsaloon\.com(?:\/[^<]*)?)<\/loc>/g)].map(match => new URL(match[1]).href));
}
async function fetchChecked(url, init = {}) {
  const response = await fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("HTTP " + response.status + " for " + new URL(url).hostname);
  return response;
}
async function run(args) {
  const submit = args.includes("--submit");
  const urls = validatePaths(args.filter(arg => arg !== "--submit"));
  if (!submit) {
    console.log("DRY RUN — no requests sent. Candidate URLs (verify against deployed sitemap before submission):");
    console.log(urls.join("\n"));
    return;
  }
  const key = process.env.INDEXNOW_KEY;
  if (!key || !/^[A-Za-z0-9-]{8,128}$/.test(key)) throw new Error("Set a valid INDEXNOW_KEY in deployment environment");
  const keyLocation = origin + "/" + key + ".txt";
  const sitemap = sitemapUrls(await (await fetchChecked(origin + "/sitemap.xml")).text());
  if (!urls.every(url => sitemap.has(url))) throw new Error("At least one URL is not in the live canonical sitemap");
  const keyBody = await (await fetchChecked(keyLocation)).text();
  if (keyBody.trim() !== key) throw new Error("Live key ownership verification failed");
  // Verify status, canonical and indexability before notifying a search engine.
  for (const url of urls) {
    const response = await fetchChecked(url);
    if (/noindex/i.test(response.headers.get("x-robots-tag") ?? "")) throw new Error("URL has noindex header");
    const html = await response.text();
    if (/<meta\b[^>]*name=["'](?:robots|bingbot)["'][^>]*content=["'][^"']*noindex/i.test(html)) throw new Error("URL has noindex meta");
    const canonicalTag = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    if (!canonicalTag || new URL(canonicalTag[1], origin).href !== url) throw new Error("Canonical mismatch");
  }
  const response = await fetchChecked(endpoint, { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: "cutsaloon.com", key, keyLocation, urlList: urls }) });
  console.log("IndexNow accepted HTTP " + response.status + " for " + urls.length + " URL(s); acceptance does not guarantee indexing.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
