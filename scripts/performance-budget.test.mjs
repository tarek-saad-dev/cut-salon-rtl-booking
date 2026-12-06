import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { auditBuild, LIMITS } from "./performance-budget.mjs";

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "cut-perf-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, ".next", "static"), { recursive: true });
  await mkdir(join(root, "public"));
  await writeFile(join(root, ".next", "static", "a.css"), "body{color:black}");
  await writeFile(join(root, ".next", "static", "a.js"), "console.log(1)");
  return root;
}
test("reports existing build and rejects missing responsive portraits", async t => {
  const root = await fixture(t);
  const result = await auditBuild(root);
  assert.equal(result.css.count, 1);
  assert.equal(result.js.count, 1);
  assert.deepEqual(result.violations, ["Responsive portrait image pair is required"]);
});
test("rejects oversized CSS, oversized portrait and missing paired image", async t => {
  const root = await fixture(t);
  await writeFile(join(root, ".next", "static", "large.css"), randomBytes(LIMITS.cssChunkGzip * 2));
  await writeFile(join(root, "public", "hero_vertical-480.webp"), Buffer.alloc(LIMITS.mobileHero + 1));
  const result = await auditBuild(root);
  assert.equal(result.violations.length, 3);
});
test("accepts the responsive portrait pair under budget", async t => {
  const root = await fixture(t);
  for (const name of ["hero_vertical-480.webp", "hero_vertical-941.webp"]) {
    await writeFile(join(root, "public", name), Buffer.alloc(1024));
  }
  assert.deepEqual((await auditBuild(root)).violations, []);
});
