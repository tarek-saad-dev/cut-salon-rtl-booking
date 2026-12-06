# Booking entry UI split (#111)

The /book intent initially imported calendar/date-fns, service selection, single/multi-branch slot lists and review UI even before a choice. React.lazy defers those component imports to their actual mounted steps, inside the existing animated step container with a bilingual Suspense status and skeleton. Existing hook, state, URL behavior, callbacks, booking APIs and no-store policy are untouched. Direct links may load the required step immediately. First-screen transfer savings are not assumed; shared imports and Next SSR can affect chunking.

New read-only browser coverage exercises intent, branch navigation and a direct service URL without submitting a booking. Fresh local fixture /book measurements use 360px / DPR2, CPU 6x, 400 and 128 Kbps, three samples each. Measures visible/hit-testable intent control, not hydration or confirmed availability. Report median and completed resources; no timing hard gate or production claims. Full later-stage interactions and independent review required before merge.

Follow-up: later-step browser test added in seo-foundation.spec.ts with exclusively intercepted synthetic bootstrap/availability/plan responses; confirm is never clicked. Exact-head execution pending. No runtime source changes in this follow-up.
