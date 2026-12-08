# Isolated attribution preparation (issue 123)

This library is test-only preparation, not a production integration or release approval. Its v1 field and allowlist constraints follow the owner-supplied description of Casher commit `34fc09c5dc782452a36c9d23f3b500f394c0313e`; the referenced source was inaccessible during this run. Recheck that exact backend implementation and its deployed version before wiring.

A future adapter must supply an approved consent state, time, path, query and storage explicitly. It must handle consent revocation, retention and storage policy according to separately approved policy. The library treats unknown consent as no capture, and denied consent removes only its owned key where possible. Failed storage permits an ephemeral result; callers must retain it themselves if needed. No browser APIs are accessed by this module.

Once the backend release and consent/retention policy are approved, integrate with the existing create orchestration only. Create one snapshot closure when an idempotency attempt begins, reuse its value for every retry and double-click of that attempt, and discard it when the attempt ends or consent is revoked. Do not persist attempt identifiers in attribution. Keep operational booking source separate. Never add booking requests or emit a success event before a server-confirmed result. Any future analytics must deduplicate without booking codes or customer data, require consent and a real supplied GA4 Measurement ID, avoid leaking URL query/referrer data, and stay off the critical path. Verify mobile budgets and safe mocked end-to-end flows before release.

Migration 039, deployment, full booking E2E, production integration, analytics and independent review remain separate gates. This work is not READY_FOR_TAREK.
