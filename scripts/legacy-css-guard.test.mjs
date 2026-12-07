import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EXCLUDED, findLegacyReferences, validateExclusions } from "./legacy-css-guard.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "cut-css-guard-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "src/components"), { recursive: true });
  mkdirSync(join(root, "src/app"), { recursive: true });
  for (const file of EXCLUDED) writeFileSync(join(root, file), "export default function Dormant() {}");
  writeFileSync(join(root, "tailwind.config.ts"), JSON.stringify(EXCLUDED.map(path => "!./" + path)));
  return root;
}
test("allows exactly the reviewed dormant files, ignoring test-only references", t => {
  const root = fixture(t);
  writeFileSync(join(root, "src/app/page.test.tsx"), "import CutClubHero from '../components/CutClubHero'");
  assert.equal(validateExclusions(root), 4);
});
test("fails closed for runtime imports and dynamic imports", t => {
  const root = fixture(t);
  writeFileSync(join(root, "src/app/page.tsx"), "const C = import('../components/CutClubHero')");
  assert.deepEqual(findLegacyReferences(root), [{ path: "src/app/page.tsx", name: "CutClubHero" }]);
  assert.throws(() => validateExclusions(root), /Restore Tailwind scanning/);
});
test("rejects missing configuration exclusions", t => {
  const root = fixture(t);
  writeFileSync(join(root, "tailwind.config.ts"), "export default {}");
  assert.throws(() => validateExclusions(root), /manifest mismatch/);
});
