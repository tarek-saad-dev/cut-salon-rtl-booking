import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Explicit allowlist only. Never infer dormancy from one viewport's CSS coverage.
export const EXCLUDED = Object.freeze([
  "src/components/CutClubHero.tsx",
  "src/components/CutClubTierJourney.tsx",
  "src/components/CutClubRewardGiftMilestones.tsx",
  "src/components/CutClubProgressEncourage.tsx"
]);
const names = EXCLUDED.map(path => path.split("/").pop().replace(/\.tsx$/, ""));
export function findLegacyReferences(root) {
  const hits = [];
  const excluded = new Set(EXCLUDED);
  function visit(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name);
      const path = relative(root, file).replaceAll("\\", "/");
      if (entry.isSymbolicLink()) throw new Error("Unexpected source symlink: " + path);
      if (entry.isDirectory()) {
        if (entry.name !== "__tests__") visit(file);
        continue;
      }
      if (excluded.has(path) || /\.(test|spec)\.[cm]?[jt]sx?$/.test(path) || !/\.(?:[cm]?[jt]sx?|mdx|css|json)$/.test(path)) continue;
      const source = readFileSync(file, "utf8");
      for (const name of names) {
        // Includes literal dynamic imports, re-exports, and conservative text references.
        // Deliberately fails even for a comment; review before reactivating a prototype.
        if (source.includes(name)) hits.push({ path, name });
      }
    }
  }
  visit(join(root, "src"));
  return hits;
}
export function validateExclusions(root) {
  const config = readFileSync(join(root, "tailwind.config.ts"), "utf8");
  for (const path of EXCLUDED) {
    if (!config.includes(JSON.stringify("!./" + path))) throw new Error("Exclusion manifest mismatch: " + path);
  }
  const hits = findLegacyReferences(root);
  if (hits.length) throw new Error("Restore Tailwind scanning before reusing legacy components: " + JSON.stringify(hits));
  return EXCLUDED.length;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    console.log("Legacy CSS exclusion guard passed: " + validateExclusions(process.cwd()) + " files");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
