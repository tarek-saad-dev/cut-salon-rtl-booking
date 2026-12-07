# Growth release candidate — issue #128

Base: `6854ddb8a1175f353eb3166a554bfa9f61865552`. Combined exact heads:
- #125 `3f523fcaeeb1084edfecc0d7297b24c7fef8367c`: CI 47759503235, 576 unit and 32 browser tests, build and budgets successful; local builder incomplete evidence superseded by hosted CI. Independent review found no material code defect but requested verification evidence; final combined review required.
- #126 `12a6739641b9163d40462ded71f75aaed8c175b8`: CI 47852254628, 576 unit and 28 browser tests, build and budgets successful.
- #127 `2d78f0080e411b92aa4f3add7ba24b1a11c583ea`: CI 47852493589, 576 unit and 29 SEO browser tests, build and budgets successful; CUT CLUB 47852493547 (8 tests) and December 47852493603 (1 test) successful.

Integrated on exact #127 tree with nonoverlapping changed blobs from #125/#126 and reconciled EnglishLanding, structuredData and structuredData.test. No dependencies changed. Separate CI evidence is not combined-head verification. Require combined CI, December, CUT CLUB, cold performance and independent review before owner-approved merge. Verify deployed service and cleanup after approval.

Excluded: Backend #529, attribution #123, GA4 credentials/consent, guides source, authentic OG photo, manufacturer evidence; no production booking or database mutation authorized. Branch maps are coordinate-based and fixture tested; verify destination against owner-supplied map links before claiming live map accuracy.

## Exact-head verification and review remediation (2026-12-07)

Head `8ef73f2684b5ed3cf2299c73b1a753a5128f2116` passed hosted CI 47857669736 (582/582 unit tests, 33/33 SEO browser, build 25/25 static pages, CSS gzip 35472, JS gzip 529545; CTA medians 4230/12523ms and booking 4238/12129ms at 400/128kbps and 6x CPU). CUT CLUB 47857669863 and December 47857669753 passed. Review comment 7487586954 required exact-head evidence and map destination confirmation. Google short links could not be resolved by the operator's web tool. A third-party Gleem directory (https://lsteo.com/en/business/cut-salon/) points to matching 31.2399378,29.9560969, but does not establish the exact short-link destination; Camp Caesar remains unverified. This follow-up gates geo schema and embedded maps for both locations, retaining the existing owner-provided links and all other identity fields. The embed/geo feature is deferred until link destination confirmation, not claimed complete. New exact-head CI/review required after this change; previous green run is evidence for the preceding head only.

## Owner evidence follow-up

Recovered original 6 December section 11 with both full named-place embed/directions pairs and explicit coordinates; matching feature IDs and coordinates verified from supplied strings, not independent live Google Maps responses. Re-enabled map and geo on this basis; directions open new tab, EN localizes embed, exact URLs tested. New CI/review required on this head. Old deferred #130 is addressed in code, not closed until acceptance. The earlier f1184cd independent PASS and hosted CI 47905132581 (584 unit, 33 browser), club and December pass are predecessor evidence only. No merge/deploy yet.
