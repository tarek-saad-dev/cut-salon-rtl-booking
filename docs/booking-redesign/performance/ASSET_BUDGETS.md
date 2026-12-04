# Performance guardrails — issue #99, first slice

This independent slice can be reviewed against main before the overlapping homepage releases (#94, #97, #100) are reconciled. It does not claim critical CSS extraction or page timing improvements.

- Optional barber discovery prefetch is skipped on Save-Data, reported 2G/3G, <=2 GB reported device memory, or <=2 logical cores. Unknown hints retain existing behavior. Real booking requests/navigation are unchanged.
- CI reuses its existing production build; no duplicate build or dependency. The Node script measures generated CSS/JS using gzip, checks each CSS chunk against a provisional 50 KiB ceiling, and checks the two responsive portrait assets when present against 65 KiB each. Legacy absence is reported explicitly until responsive PRs land. Once those land, require both files permanently.
- Total generated CSS/JS includes all routes and is NOT initial page transfer. The 50 KiB ceiling is a provisional regression guard, not the 25 KiB critical CSS target. Actual first-screen network timings, route-specific CSS/JS coverage, medians and no-JS browser checks remain pending on the reconciled release.
- Run `npm test`, `npm run build`, `node --test scripts/performance-budget.test.mjs`, `node scripts/performance-budget.mjs`. GitHub CI must verify the exact head. The CI file also changes in #94; reconcile its additions without dropping either set of checks. No deployment or production mutation.
