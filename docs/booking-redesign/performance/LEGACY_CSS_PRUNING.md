# CSS pruning (#109)

Measured first-CTA stylesheet coverage on #108: 30,633 / 220,346 uncompressed source offsets used in the largest sheet, approximately 13.9%. Coverage alone is not a safe deletion criterion. This change excludes only four legacy presentation prototypes from Tailwind's content scan, retains every source file, and runs a conservative source reference guard before npm run build. The guard also rejects source symlinks and manifest mismatches. Tests use temporary fixtures and remove them. Reuse of these files requires restoring scan coverage first; the guard detects literal references, not arbitrary computed module paths.

Baseline largest CSS 35,860 B gzip (deployed candidate #103 / #108). Report actual new production-build gzip and cold CTA medians after CI. Do not claim reductions before results. Current CUT CLUB, booking, December and SEO functionality must be verified; no cache or production changes here. No broad purge, extra Tailwind builds, CSS duplication, or dependencies.

Next: route-specific stylesheet isolation only after mapping all shared imports and interaction states. Do not remove unmatched rules from a single mobile trace.

Initial CI 47422560293 passed 568 Vitest, legacy guard (four files), three guard fixtures and production build. Largest CSS 33,771 B gzip vs 35,860 B baseline (2,089 B less; 5.83%). Total CSS 35,219 vs 37,308 B. Browser smoke was skipped because the previous path filter omitted Tailwind configuration; the updated workflows include shared CSS/build inputs for SEO, December and CUT CLUB. Do not claim browser or CTA improvements until new runs complete.
