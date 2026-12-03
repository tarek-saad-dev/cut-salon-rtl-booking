import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePaths, sitemapUrls } from "./indexnow.mjs";
test("only canonical local path candidates, deduplicated", () => {
  assert.deepEqual(validatePaths(["/", "/en/groom", "/en/groom"]), ["https://cutsaloon.com/", "https://cutsaloon.com/en/groom"]);
  for (const path of ["https://example.com", "//example.com", "/booking", "/client/profile", "/api/x", "/book/confirm", "/offers/old", "/prices?x=1", "/en/../client", "/en/groom#x"]) assert.throws(() => validatePaths([path]));
  assert.throws(() => validatePaths([]));
});
test("live sitemap parser permits only canonical host", () => {
  assert.deepEqual([...sitemapUrls("<loc>https://cutsaloon.com/</loc><loc>https://cutsaloon.com/en/groom</loc><loc>https://other.test/</loc>")], ["https://cutsaloon.com/", "https://cutsaloon.com/en/groom"]);
});
