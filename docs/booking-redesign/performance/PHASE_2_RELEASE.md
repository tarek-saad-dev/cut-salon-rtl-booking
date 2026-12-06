# Phase 2 integrated release (#113)

Base: deployed main 272f57f9d97683f7c09911bc90c6d4d013b5ccca. Integrates exact #108 cfe54c9ff7f04fbdd93f75d13274b858229ce2db, #110 1be587d849d1e0e204f709473c5ea652c8040fb4, #112 9b2a97f33fffb05925234d2413204dcb50d708c1. Retain the three draft PRs as evidence; do not merge them individually. CI combines delivery audit tests and expanded shared-CSS triggers. Browser spec preserves corrected CSS coverage, cache/no-store assertions, booking entry smoke and both cold network profiles. No new dependencies.

## Constituent verification (not combined results)
- #108 CI 47421021521: 568 Vitest, 22 browser, cache header assertions passed.
- #110 CI 47425395797: 568 Vitest, 21 browser, guard passed, 33,771 B largest CSS gzip versus 35,860 B baseline; cold home CTA medians 4,618 and 13,435 ms. December 47425396062 and CUT CLUB 47425395790 passed.
- #112 CI 47425692403: 568 Vitest, 24 browser; /book intent visibility medians 4,808 and 14,291 ms. No comparable pre-split /book baseline. All measurements are local fixture, 400/128 kbps, 6x CPU, three fresh samples. Not field timings or proof of hydration.

## Release gate
Run exact integrated head CI + December + CUT CLUB. Review later-step lazy loading and no-store behavior; independent review must clear material findings. Confirm actual production service directory, disk headroom, root-owned deploy script behavior and recoverable rollback before approval. Only owner-approved consolidated merge may trigger VPS deploy. After deploy, verify exact running release, service, read-only HTTP and catalog checks, compare `node scripts/delivery-audit.mjs https://cutsaloon.com` and local upstream on VPS `node scripts/delivery-audit.mjs http://127.0.0.1:3002`; never create real bookings or mutate member data. Do not remove active files or prior recoverable release. Cleanup only identified inactive temporary artifacts after health checks.

Nginx compression/HTTP2, VPS resources, route-specific CSS extraction and field performance remain open. No live server changes in this candidate.

## Host and independent review evidence (2026-12-06)
Exact original integrated head 534c878df79834c7433855ba846e93bcc7af6278: CI 47471230850 (568 unit, 25 browser), December 47471230504 and CUT CLUB 47471230427 all completed successfully. Operator built that head on VPS in an isolated directory (921 MiB), ran loopback smoke at port 13002 for /, /book, /en, /cut-club, /offers/december (all 200), verified four artwork max-age=86400 and booking private no-store, stopped temporary service, verified original service remained active. Current production 272f57f9d97683f7c09911bc90c6d4d013b5ccca; original build and env links confirmed. Actual rollback activation remains untested. Review 47695302007 returned CHANGES_REQUIRED; fix run 47696876295 returned NO_CHANGES. Added browser-only synthetic bootstrap, availability and plan routing test directly to this branch because Codex did not resolve missing fixtures. No product source changes, no real booking request, no confirmation. New exact head must pass all required gates and independent review; old evidence remains tied to original head.
