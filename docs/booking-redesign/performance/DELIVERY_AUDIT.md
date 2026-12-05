# Delivery audit (#107)

After #103 deployed, this slice adds a one-day cache policy for exactly four optimized public WebP images. Names are not hashed: do not use immutable or a one-year TTL; use new filenames if immediate artwork replacement is necessary. Browser tests check actual Next production responses. Booking /book stays no-store; no caching is added for HTML, accounts, offers, APIs or availability. Next static hashed assets retain framework defaults.

Read-only host/public audit: `node scripts/delivery-audit.mjs https://cutsaloon.com` and, on the VPS only, `node scripts/delivery-audit.mjs http://127.0.0.1:3002`. Requires existing curl. Six sequential bounded GETs per run, no redirects, cookies, credentials or persisted response bodies. Compare TTFB/HTTP version, compression, cache headers and image bytes; these are individual probes, not field Web Vitals. WebP is already compressed; do not gzip images. Curl HTTP version depends on local build capabilities.

Before changing Nginx, inspect locally: `sudo nginx -t`, `nginx -V 2>&1`, `systemctl show cut-client.service -p ActiveState -p MainPID -p WorkingDirectory -p MemoryCurrent -p CPUUsageNSec`, `df -h /home/cutclient`, `free -m`. Inspect effective relevant vhost directives locally without sharing secrets or a full config dump. Confirm compression for HTML/CSS/JS, HTTP/2 negotiation, proxy buffering and existing cache rules; do not apply a generic config or cache personalized responses. Changes need separate reviewed candidate, verified rollback and health. No host changes in this PR.

CSS coverage: fix escaped pathname regex that produced empty stylesheetUsage; offsets are diagnostics, not a deletion or gzip savings measure. Critical CSS splitting and real cold /book latency remain outstanding.
