# Integrated release candidate (#102)

Source heads: #94 510a3f7, #97 bc8d73d, #100 c5d3cfe, #101 fbd9a5f. Nine overlapping paths reconciled: reuse responsive assets and HeroPicture; use #97 streaming home/hero and add #94 structured data; preserve #94 booking semantic headings with #100 media-scoped backgrounds; combine CI gates. Added no-JS assertions and booking artwork checks using existing browser fixtures. Shared device policy also gates optional hero strip and bootstrap prefetch; mobile no longer requests the desktop-only hero strip.

No new dependencies, no production writes/deploy. Exact integrated build, tests, browser smoke and independent review required. CSS chunk limit remains 50 KiB transitional, not a claim that critical CSS is reduced; cold network/CPU timing and full VPS deployment/rollback verification remain outstanding. Do not merge the constituent drafts separately.
