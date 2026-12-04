import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";

// Transitional asset guardrails, not page-transfer or Web Vitals thresholds.
export const LIMITS = Object.freeze({ cssChunkGzip: 50 * 1024, mobileHero: 65 * 1024 });
export async function auditBuild(root = process.cwd()) {
  const files = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (entry.isFile() && /\.(css|js)$/.test(entry.name)) {
        const bytes = await readFile(path);
        files.push({ path: path.slice(root.length + 1), raw: bytes.length, gzip: gzipSync(bytes).length });
      }
    }
  }
  root = resolve(root);
  await walk(join(root, ".next", "static"));
  const css = files.filter(f => f.path.endsWith(".css")).sort((a, b) => b.gzip - a.gzip);
  const js = files.filter(f => f.path.endsWith(".js")).sort((a, b) => b.gzip - a.gzip);
  if (!css.length || !js.length) throw new Error("Missing production CSS or JS assets; run next build first");
  const violations = css.filter(f => f.gzip > LIMITS.cssChunkGzip)
    .map(f => f.path + " exceeds transitional CSS chunk gzip limit: " + f.gzip);
  const images = [];
  for (const name of ["hero_vertical-480.webp", "hero_vertical-941.webp"]) {
    try {
      const size = (await stat(join(root, "public", name))).size;
      images.push({ name, bytes: size });
      if (size > LIMITS.mobileHero) violations.push(name + " exceeds mobile hero budget: " + size);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  if (images.length === 1) violations.push("Responsive portrait image pair is incomplete");
  return {
    css: { count: css.length, gzipTotal: css.reduce((n, f) => n + f.gzip, 0), largest: css.slice(0, 5) },
    js: { count: js.length, gzipTotal: js.reduce((n, f) => n + f.gzip, 0), largest: js.slice(0, 5) },
    images,
    legacyPortraits: images.length === 0,
    violations,
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const report = await auditBuild();
    console.log(JSON.stringify(report, null, 2));
    if (report.legacyPortraits) console.warn("Legacy portrait assets: responsive budget activates when WebP pair lands.");
    if (report.violations.length) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
