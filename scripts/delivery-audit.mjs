import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const ORIGINS = ["https://cutsaloon.com", "http://127.0.0.1:3002"];
export const PATHS = Object.freeze(["/", "/book", "/hero-1280.webp", "/hero-1672.webp", "/hero_vertical-480.webp", "/hero_vertical-941.webp"]);
const FIELDS = new Set(["cache-control", "content-encoding", "content-type", "content-length", "vary", "etag", "age"]);
const MARKER = "CUT_AUDIT_METRICS:";
export function probeUrl(origin, path) {
  if (!ORIGINS.includes(origin) || !PATHS.includes(path)) throw new Error("Only approved public or loopback GET probes are allowed");
  return origin + path;
}
export function parseProbe(output) {
  const marker = output.lastIndexOf(MARKER);
  if (marker < 0) throw new Error("Missing curl metrics");
  const headers = {};
  for (const line of output.slice(0, marker).split(/\r?\n/)) {
    if (/^HTTP\//i.test(line)) { for (const key of Object.keys(headers)) delete headers[key]; continue; }
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const key = line.slice(0, colon).toLowerCase();
    if (FIELDS.has(key)) headers[key] = line.slice(colon + 1).trim();
  }
  const [status, httpVersion, ttfb, total, downloaded] = output.slice(marker + MARKER.length).trim().split(" ");
  if (!/^\d{3}$/.test(status) || !httpVersion || ![ttfb,total,downloaded].every(v => v !== undefined && Number.isFinite(Number(v)))) throw new Error("Invalid curl metrics");
  return { status: Number(status), httpVersion, ttfbMs: Math.round(Number(ttfb)*1000), totalMs: Math.round(Number(total)*1000), downloadedBytes: Number(downloaded), headers };
}
export function curlArgs(origin, path) {
  return ["--disable", "--silent", "--show-error", "--request", "GET", "--connect-timeout", "5", "--max-time", "15", "--max-filesize", "2097152", "--compressed", "--output", "/dev/null", "--dump-header", "-", "--write-out", "\n"+MARKER+"%{http_code} %{http_version} %{time_starttransfer} %{time_total} %{size_download}\n", probeUrl(origin,path)];
}
export function audit(origin) {
  const results = [];
  for (const path of PATHS) {
    try {
      const raw = execFileSync("curl", curlArgs(origin,path), { encoding: "utf8", timeout: 17000, maxBuffer: 65536, stdio: ["ignore","pipe","pipe"] });
      results.push({ path, ...parseProbe(raw) });
    } catch {
      results.push({ path, error: "Probe failed; inspect connectivity/curl support without exposing credentials." });
    }
  }
  return results;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const origin = process.argv[2] ?? ORIGINS[0];
  if (!ORIGINS.includes(origin)) { console.error("Unsupported origin"); process.exitCode=2; }
  else {
    const results = audit(origin);
    console.log(JSON.stringify({ origin, observations: results },null,2));
    if (results.some(x => x.error || x.status !== 200)) process.exitCode=1;
  }
}
