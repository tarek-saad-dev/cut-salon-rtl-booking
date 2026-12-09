# CUT CLUB — dynamic referral rewards read integration candidate

Backend dependency: casher PR #464, commit c65767f (Phase 32A).
The prior a9da4e8 staging rollback and cleanup passed; c65767f has no
recorded Actions runs at preparation time and PR mergeability reports dirty.
Do not activate or advance the integrated release until backend checks pass.

Default-off server flag CUT_CLUB_WEBSITE_DYNAMIC_REWARDS_READ_ENABLED.
Existing cookie-only Casher BFF transport and strict response schema.
Wallet panel performs explicit no-store read only for linked members;
no polling, purchase, credit consumption, voucher reveal or redemption.
Existing wallet/member and legacy referral contracts remain unchanged.
Read-only panel distinguishes missing coins from zero and credit in EGP
from discount percentages. No new dependency, secret, deployment or migration.
Unit/DOM tests added, not yet executed. Actual cookie/BFF HTTP transport,
linked member browser acceptance and production release checks outstanding.
Secure coin redemption is not part of this candidate.

## Synthetic browser acceptance extension
Reuse the existing guarded TLS/Next.js Playwright fixture and CI job.
Only the fixture preload intercepts Casher fetches; the browser uses
the real website gateway, session cookie, API route, serverCasher
transport and strict DTO parser. Added three cases (360px/mobile,
1440px/desktop, guest/malformed/link-required), distinct A/B account
responses including zero, explicit GET only, cache/no-CORS checks and
no action buttons. Flag enabled solely in the existing synthetic
Playwright config. No additional service, dependency or workflow.
These tests are prepared, not run, pending reconciled backend CI.
