import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const PUBLIC_ORIGIN = "https://cutsaloon.com";
export const LOCAL_ORIGIN = "http://127.0.0.1:3002";
const origins = new Set([PUBLIC_ORIGIN, LOCAL_ORIGIN]);
const publicPaths = ["/", "/book", "/hero-1280.webp", "/hero-1672.webp", "/hero_vertical-480.webp", "/hero_vertical-941.webp"];
const staticPath = /^\/_next\/static\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]+\.(?:css|js)$/;
const fields = new Set(["cache-control", "content-encoding", "content-type", "content-length", "vary", "age", "etag"]);
const marker = "\nCUT_DELIVERY_METRICS:";
export function allowedPath(path) {
  return typeof path === "string" && (publicPaths.includes(path) || (staticPath.test(path) && !path.split("/").some(x => x === "." || x === "..")));
}
export function selectAssets(html) {
  const out = [];
  for (const match of html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
    const path = match[1];
    if (!staticPath.test(path) || !allowedPath(path)) continue;
    const extension = path.endsWith(".css") ? ".css" : ".js";
    if (!out.some(x => x.endsWith(extension))) out.push(path);
    if (out.length === 2) break;
  }
  return out;
}
export function probeArgs(path, encoding = "compressed", captureBody = false, origin = PUBLIC_ORIGIN) {
  if (!origins.has(origin)) throw Error("Disallowed origin");
  if (!allowedPath(path) || !["compressed", "identity"].includes(encoding) || (captureBody && path !== "/")) throw Error("Disallowed probe");
  return ["--disable", "--silent", "--show-error", "--request", "GET",
    "--noproxy", "*", "--connect-timeout", "5", "--max-time", "20", "--max-filesize", "2097152",
    ...(encoding === "compressed" ? ["--compressed"] : ["--header", "Accept-Encoding: identity"]),
    "--dump-header", "-", "--output", captureBody ? "-" : "/dev/null",
    "--write-out", marker+"%{http_code} %{http_version} %{time_starttransfer} %{time_total} %{size_download}\n", origin + path];
}
export function parseProbe(raw, captureBody = false) {
  const split = raw.lastIndexOf(marker);
  if (split < 0) throw Error("Missing metrics");
  const vals = raw.slice(split+marker.length).trim().split(/\s+/);
  if (vals.length !== 5 || !/^\d{3}$/.test(vals[0]) || !vals.slice(2).every(v=>Number.isFinite(Number(v)) && Number(v)>=0)) throw Error("Invalid metrics");
  let rest=raw.slice(0,split), headers={};
  // curl header blocks may include a proxy CONNECT or informational response.
  while (/^HTTP\//.test(rest)) {
    const boundary=/\r?\n\r?\n/.exec(rest);
    if (!boundary) throw Error("Incomplete headers");
    headers={};
    for (const line of rest.slice(0,boundary.index).split(/\r?\n/)) {
      const colon=line.indexOf(":");
      if(colon<0)continue;
      const key=line.slice(0,colon).toLowerCase();
      if(fields.has(key)) {
        const value=line.slice(colon+1).trim();
        // Preserve repeated Cache-Control / Vary fields rather than overwriting earlier directives.
        headers[key]=Object.hasOwn(headers,key)?headers[key]+", "+value:value;
      }
    }
    rest=rest.slice(boundary.index+boundary[0].length);
  }
  return { metrics: {status:Number(vals[0]),protocol:vals[1],ttfbMs:Math.round(Number(vals[2])*1000),totalMs:Math.round(Number(vals[3])*1000),downloadedBytes:Number(vals[4]),headers}, ...(captureBody?{body:rest}:{}) };
}
function probe(path,encoding="compressed",captureBody=false,origin=PUBLIC_ORIGIN) {
  try {
    return parseProbe(execFileSync("curl",probeArgs(path,encoding,captureBody,origin),{encoding:"utf8",timeout:22000,maxBuffer:3*1024*1024,stdio:["ignore","pipe","pipe"]}),captureBody);
  } catch { return {metrics:{error:"Bounded GET failed"}}; }
}
export function runAudit(origin=PUBLIC_ORIGIN) {
  if(!origins.has(origin))throw Error("Disallowed origin");
  const home=probe("/","compressed",true,origin);
  const observations=[{path:"/",encoding:"compressed",...home.metrics}];
  for (const path of publicPaths.slice(1)) observations.push({path,encoding:"compressed",...probe(path,"compressed",false,origin).metrics});
  const assets=home.metrics.status===200?selectAssets(home.body??""):[];
  for (const path of assets) for (const encoding of ["compressed","identity"]) observations.push({path,encoding,...probe(path,encoding,false,origin).metrics});
  return {origin,observations,findings:cacheFindings(observations),discoveredAssets:assets.length,notes:"Single sequential read-only probes from CI; downloadedBytes is curl wire body size, not full page transfer. No field performance claim."};
}
export function cacheFindings(observations) {
  const findings=[];
  for (const o of observations) {
    if (o.status!==200 || o.encoding!=="compressed") continue;
    const directives=(o.headers?.["cache-control"]??"").toLowerCase().split(",").map(v=>v.trim());
    const names=directives.map(v=>v.split("=")[0].trim());
    const positiveAge=directives.some(v=>/^max-age\s*=\s*"?[1-9][0-9]*"?$/.test(v));
    if(o.path==="/book" && (!names.includes("no-store") || names.includes("public") || positiveAge)) findings.push({path:o.path,code:"BOOK_CACHE_POLICY_REVIEW"});
    if(staticPath.test(o.path) && (!positiveAge || names.includes("no-store") || names.includes("no-cache") || names.includes("private"))) findings.push({path:o.path,code:"STATIC_CACHE_LIFETIME_REVIEW"});
    if(o.path.endsWith(".webp") && (!positiveAge || names.includes("no-store") || names.includes("no-cache") || names.includes("private"))) findings.push({path:o.path,code:"ARTWORK_CACHE_LIFETIME_REVIEW"});
  }
  return findings;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const origin=process.argv[2]??PUBLIC_ORIGIN;
  if(!origins.has(origin)){console.error("Unsupported origin");process.exitCode=2;}
  else {
    const report=runAudit(origin);
    console.log(JSON.stringify(report,null,2));
    if(report.discoveredAssets!==2||report.observations.some(x=>x.error||x.status!==200))process.exitCode=1;
  }
}
