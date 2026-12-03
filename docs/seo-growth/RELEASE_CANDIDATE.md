# CUT Salon December organic growth — integrated release candidate (#93)
Single frontend candidate against main 039c8ea8701f41693b24b6576951e99880cda8b8; cumulative implementation from #87, #88, #89, #90, #92. Preserve these draft PRs as review/evidence only; do not merge them individually. This eliminates five separate main-triggered deploys in favor of one human-approved frontend release. Casher #458 remains independent and is not a prerequisite for public service pages.
## Evidence before integration
- Foundation #87: 534 unit, 6 browser, build passed.
- Revenue #88: 540 unit, 10 browser, build passed.
- English #89: 544 unit, 12 browser, build passed.
- GEO #90: 547 unit, 13 browser, 2 Node tests, build passed.
- Monitoring #92: exact-head CI #260 started; integrated candidate must pass all checks independently.
## Release gates
1. Verify main and exact candidate head; full CI, independent review, resolve material findings. Do not equate draft or green CI with deployment readiness.
2. Owner confirms official branch address/hours; until confirmed use existing locality-only facts and existing maps. Do not fabricate ratings, hours, coordinates, prices or offers.
3. Confirm actual VPS deploy script /usr/local/sbin/deploy-cutclient, active service paths, dependencies, environment and health mechanism. Before merge obtain measured disk use and verified rollback method. Retain recoverable previous release until smoke/health pass; remove only obsolete task artifacts after verifying dependencies and rollback. No deletion of production data, uploads, sessions or credentials. No production DB access by agents.
4. Human approves and merges ONLY the consolidated candidate. Existing main workflow auto-deploys; no manual dispatch. Check deploy result, public GET-only health, API/catalog availability through approved public endpoint, no real customer booking mutation, branch pages, language pairs, archived offer, service health and storage. Run main-only SEO monitor after deploy. Do not submit IndexNow until verified key is configured and owner authorizes.
5. Mark older PRs superseded only after approved integrated merge. External Google/Bing/GBP/GA4 setup, live crawler access, actual CWV and marketing attribution remain independent tasks.
## Known constraints
No independent review or VPS rollback evidence yet. Shared root HTML language defaults to Arabic until hydration; English content carries explicit language/direction. English homepage is focused rather than full campaign parity. Existing public APIs supply prices; fixture tests are not proof of actual production prices. Monitor probes static public routes, not customer data, actual search rank or field CWV. Weekly automation only activates from main. Do not claim any external platform settings changed.
