# Integrated release candidate (#102)

Source heads: #94 510a3f7, #97 bc8d73d, #100 c5d3cfe, #101 fbd9a5f. Nine overlapping paths reconciled: reuse responsive assets and HeroPicture; use #97 streaming home/hero and add #94 structured data; preserve #94 booking semantic headings with #100 media-scoped backgrounds; combine CI gates. Added no-JS assertions and booking artwork checks using existing browser fixtures. Shared device policy also gates optional hero strip and bootstrap prefetch; mobile no longer requests the desktop-only hero strip.

No new dependencies, no production writes/deploy. Exact integrated build, tests, browser smoke and independent review required. CSS chunk limit remains 50 KiB transitional, not a claim that critical CSS is reduced; cold network/CPU timing and full VPS deployment/rollback verification remain outstanding. Do not merge the constituent drafts separately.

## Baseline on 7d8ca0d
Hosted CI 47414762868 passed 568 Vitest and 20 browser tests. Median CTA: 4739 ms at 400 kbps / 400 ms latency and 14550 ms at 128 kbps / 800 ms; CPU 6x. CSS completed transfer at CTA 38410 B; JS 33203–44265 B; no hero completed at CTA. These are local fixture lab observations, not production field results. Latest candidate removes already-visible hero motion wrappers, lazily loads desktop strip and schedules optional booking boot after window load; CSS rule usage is reported as observed/used rule counts (not byte savings). Repeat the exact measurement before claiming improvement.

## c8a7e71 verified baseline and next slice
CI 47416042179: 568 unit tests, 20 browser tests and build passed; medians 4892 ms / 14340 ms. Total generated JS gzip grew from 504470 to 512885 B, and completed JS was 44269 B at CTA. No meaningful timing win claimed. Latest slice extracts mobile menu from first-load imports, excludes test files from Tailwind scan, and records navigation timing plus merged CSS rule offset ranges versus stylesheet lengths. Offsets are uncompressed diagnostic units, not bytes saved or a safe deletion list. No broad critical CSS extraction yet.
