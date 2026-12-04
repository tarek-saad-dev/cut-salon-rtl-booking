# CSS pruning (#109)

Measured first-CTA stylesheet coverage on #108: 30,633 / 220,346 uncompressed source offsets used in the largest sheet, approximately 13.9%. Coverage alone is not a safe deletion criterion. This change excludes only four legacy presentation prototypes from Tailwind's content scan, retains every source file, and runs a conservative source reference guard before npm run build. The guard also rejects source symlinks and manifest mismatches. Tests use temporary fixtures and remove them. Reuse of these files requires restoring scan coverage first; the guard detects literal references, not arbitrary computed module paths.

Baseline largest CSS 35,860 B gzip (deployed candidate #103 / #108). Report actual new production-build gzip and cold CTA medians after CI. Do not claim reductions before results. Current CUT CLUB, booking, December and SEO functionality must be verified; no cache or production changes here. No broad purge, extra Tailwind builds, CSS duplication, or dependencies.

Next: route-specific stylesheet isolation only after mapping all shared imports and interaction states. Do not remove unmatched rules from a single mobile trace.
