# CUT Salon Client — Agent Rules

GitHub issues are the source of truth for task scope. Pull requests are the source of truth for implementation, verification, review findings, and release readiness.

Read `docs/agent-control-plane/CONTROL-PLANE.md` before changing code.

## Project

- Repository: `tarek-saad-dev/cut-salon-rtl-booking`
- Base branch: `main`
- Stack: Next.js 16, React 18, TypeScript, Tailwind CSS
- Package manager: npm
- Install: `npm ci`
- Tests: `npm test`
- Build: `npm run build`
- Local runtime: `npm run dev`
- Production: `https://cutsaloon.com`

## Execution guardrails

- One builder branch per issue: `codex/issue-<number>`.
- Implement only the originating issue scope.
- Never commit secrets or credentials.
- Authorized agents may merge and deploy routine scoped changes after technical verification; no separate human approval is required.
- Push/merge of runtime changes to `main` triggers `.github/workflows/deploy-vps.yml` and production deployment. Changes limited to AGENTS.md, the control-plane policy document or the deployment workflow do not rebuild the application; use the existing manual route when workflow execution is necessary.
- `READY_FOR_TAREK` is a legacy workflow status meaning technically ready for agent merge and deployment, not awaiting human approval.
- Prefer targeted tests while developing. The control workflow also runs the repository verification gate.
- Separate pre-existing failures from regressions.

## Production data safety

This frontend talks to Casher public APIs. Agent verification must not create, cancel, reschedule, or otherwise mutate real production bookings, customer profiles, loyalty state, or other business data.

- Prefer unit/component tests and mocks for mutation flows.
- Local browser smoke must avoid submitting real production mutations.
- Read-only production API requests may be used only when needed and safe.
- Do not treat a successful page load as proof that mutation flows are safe.
- Do not use production secrets on the Codex runner.

## Lifecycle

`PLANNED -> BUILDING -> REVIEW -> FIXING -> REVIEW -> READY_FOR_TAREK -> MERGED`

`READY_FOR_TAREK` requires:
- issue scope complete
- current PR head verified
- tests/build green, or clearly named pre-existing failures
- independent Codex review with no unresolved material findings
- no unsafe production-data mutation during verification
- PR open against `main`
- safe to deploy immediately after technical verification

## Control model

ChatGPT is the normal operator console. It translates Tarek's natural-language requests into validated command envelopes on the dedicated `codex-control` branch.

Supported actions:

- `EXECUTE`
- `REVIEW`
- `FIX_FINDINGS`

Exact owner comments remain a manual fallback:

- `DEV_ACTION: EXECUTE`
- `DEV_ACTION: REVIEW`
- `DEV_ACTION: FIX_FINDINGS`

A push to `codex-control` must never deploy production. Routine status checks are handled by ChatGPT from GitHub without spending a Codex run.

## Trust boundary

The self-hosted Codex job must not receive repository write credentials.

Codex may:
- read the authorized issue/PR context
- edit the isolated workspace for EXECUTE/FIX
- inspect the exact PR head for REVIEW
- run safe local verification
- emit a patch/result artifact

Codex must not:
- push directly
- perform GitHub writes or deployment from the credential-free builder runtime (the authorized delivery agent may do these through the established control plane)
- access production secrets
- mutate real production business data

GitHub writes happen only in the GitHub-hosted finalizer job.

Cursor Cloud Agents are not required for routine execution, review, or fixes in this control plane.

## DRVO central infrastructure reference

- Authorized operators consult the private `tarek-saad-dev/drvo-infrastructure` repository, its `AGENTS.md`, `DATABASE_ACCESS.md` and `projects/registry.json` for verified project mapping and approved operations. Stop if access or mapping is missing.
- Owner policy: routine task-scoped review, merge and deployment are authorized without separate human approval when technical gates pass. Follow the current central `AGENTS.md`; older human-only routine merge/deploy rules are superseded. Preserve migration, data safety, review, rollback and credential boundaries. Never give untrusted jobs production credentials.
- Do not copy passwords, connection strings, host credentials, private registry contents or production data into this repository, issues or logs. Use approved private operations and bounded project-scoped diagnostics; prefer read-only database grants. Require explicit approval and verified recovery for destructive data actions and schema migrations.
