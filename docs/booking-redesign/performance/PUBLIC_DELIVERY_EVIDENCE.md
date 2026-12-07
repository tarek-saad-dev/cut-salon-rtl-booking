# Production delivery evidence (#117)

Standalone path-scoped PR job uses existing curl and Node only; no npm install, no build, no production credentials, no SSH, no redirects or persisted body files. Six fixed public GETs plus up to two static assets each with compressed and identity encoding (maximum ten GETs). Home HTML is parsed in bounded process memory only to discover first local Next CSS/JS; never log HTML, cookies, auth or raw errors. Report selected headers, negotiated HTTP protocol, curl body bytes and TTFB. Check /book no-store separately before recommending cache changes. Public endpoint may be inaccessible from hosted runner; report failures without retry storms. This is a single regional CI observation, not VPS upstream timing or real-user latency.

For VPS follow-up: compare public and local upstream using this same probe; inspect existing nginx config locally without exposing credentials, compression modules and HTTP/2 support, active service directory, memory and disk. Do not edit Nginx or production until actual evidence and rollback exist. No deployment from this branch.

## Initial public evidence — 2026-12-05 04:00 UTC
Run 47476312813 passed all 10 probes, all HTTP/2 and status 200. Home TTFB 331 ms (17,704 compressed body bytes); booking 309 ms (9,975 B); sampled CSS Brotli 258 B vs 484 B identity; sampled JS gzip 9,392 B vs 32,720 B identity. Mobile WebP 24,182/62,100 B. All reported Cache-Control values were no-transform. Important limitation: first parser retained only last occurrence of repeated headers, so absence of no-store / immutable was not conclusive. Updated parser preserves repeated selected headers. Review findings are diagnostics, not automatic config changes or deploy gates.

Run the exact same bounded probe against both layers from VPS:
`node scripts/public-delivery-probe.mjs http://127.0.0.1:3002`
`node scripts/public-delivery-probe.mjs https://cutsaloon.com`
The loopback origin is fixed; no arbitrary hosts, ports, query strings, redirects or credentials. No proxy environment used. If local upstream includes expected directives and public does not, investigate proxy/CDN rewrite; if both lack them, inspect application/runtime first. Do not add broad cache headers. Keep no-store on booking/account/API; hashed static immutable only when proven hashed; stable artwork bounded one day after #114. Preserve existing no-transform if required without replacing stricter policy. Test config, verified rollback and health required for any future host change. No live edits.

## Confirmed live evidence
Corrected repeated-header audit run 47478835863 succeeded: booking private/no-store and sampled hashed CSS/JS public max-age=31536000 immutable preserved; four artwork paths still max-age=0. Operator VPS checks independently confirmed upstream and public cache headers, HTTP/2 and gzip. No Nginx change needed for these policies. CPU steal averaged about 16% over a later 30-second sample; provider investigation is separate. No live configuration changes.
