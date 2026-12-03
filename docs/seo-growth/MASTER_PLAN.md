# CUT organic growth — December 2026
Issue #86 foundation candidate; direct GitHub work explicitly requested by owner after runner SANDBOX failure. No main changes or deployment.
- Foundation: canonical branch data, public entity graph, local pages, sitemap, archived November offer, responsive hero.
- Revenue pages: #33, /groom, /services/hair-protein, useful service hub and server-visible current prices; reuse Casher contracts and existing groom handoff.
- Search expansion: dedicated English URLs with reciprocal hreflang, substantive real service content, verified listings (Google/Bing/Apple), search crawler reachability.
- Measurement: Search Console, GBP, Bing, GA4 and aggregate attribution through booking/paid visit; consent-based review requests without incentives. Never send customer PII to analytics.
- Continuous QA: release checks for canonical URLs, schema, robots, booking regression and image delivery; weekly unbiased local/GEO sampling, monthly baseline comparisons. No guaranteed rankings.

## Evidence and constraints
Owner report 2026-12-02: Gleem 656 reviews/4.9, Camp 102/5.0; not independently verified. Main base 039c8ea8701f41693b24b6576951e99880cda8b8. Reuse #29 branch copy and #83 stable graph identities, with #27 image blobs/picture. No stale draft font changes: current main already uses localFont and no next/font/google in root layout. Actual VPS build/rollback not verified.
Gleem street conflict: legacy Yousry Kamha vs reported Mamdouh Abdel Razek (opposite Trade Union Club). Camp reported Farah Street off El Geish; exact address not verified. Both displayed locality-only with existing maps; confirm official street and opening hours before publishing. Reported Gleem 11:30–02:00, Friday until 01:00; Camp 13:00–12 م ambiguous. No hours/ratings/coordinates guessed. Keep /booking management/noindex, /book new booking, /cut-club and December flags.
November offer ended 30 Nov: archived page noindex with current prices/book links, removed from sitemap. No backend package changes.
## QA gate
GitHub-hosted CI for exact draft head, independent review, browser mobile/desktop and GET-only smoke, verify branch handoff and noindex, confirm VPS safe deployment/rollback before explicit human approval. Do not test real booking or modify production. No new dependency/database. Remaining: verify hours/address, book heading structure, meaningful alt audit, source generation and actual image request counts, real Core Web Vitals, social share photo approval. No test success claimed before CI.

## Foundation follow-up (PR #87)
First exact-head GitHub-hosted CI run 47191797424 passed 89 files/531 tests and Next production build at f9a31ff. Follow-up replaces duplicate mobile/desktop booking headings with one accessible semantic H1, preserves visible typography, reuses compressed hero asset on booking, and adds static regression plus local-only Playwright smoke. Revalidate new head; old CI evidence does not cover new commit. Browser smoke blocks cross-origin browser traffic and non-GET/HEAD requests; no real booking is created. Run after npm run build: npx playwright install chromium && npx playwright test -c playwright.seo.config.ts. Browser gate covers selected public pages, not full account, booking mutation or all image alt inventory. No confirmed NAP hours, real-world CWV, or VPS rollback evidence yet.

## Hosted CI compatibility
Run 47192937447 at e42e665: 90 test files / 534 tests PASS, Next build and TypeScript PASS. Browser installation failed before any browser test executed: Playwright 1.59.1 does not support ubuntu26.04-x64. Pin hosted CI to ubuntu-24.04 LTS rather than disabling the browser gate, introducing dependencies or altering VPS deployment. Revalidate the new head. Review runner OS support during future Playwright upgrades.

## Browser gate follow-up
Run 47194299895 on Ubuntu 24.04 installed Chromium and ran six tests: five passed. Desktop home requested /hero-1672.webp plus unexpected /hero_vertical-480.webp. The booking shell renders eager decorative imgs using the same vertical asset; route speculation is a plausible source (not definitively traced). Replace booking decorative images with CSS backgrounds, rendered only in the applicable viewport, so React cannot emit eager image preloads during route prefetch. Preserve the strict one-image assertion and add a paint/load checkpoint. Use headless-shell-only Chromium install to avoid unnecessary full browser download. Re-run before claiming resolution.
