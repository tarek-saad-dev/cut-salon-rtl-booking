# Branch identity

The addresses, telephone numbers, coordinates and weekly hours in `src/lib/branches.ts` were supplied by the owner on 6 December 2026; they are business-provided and have not been independently verified against Google Business Profiles. Existing branch routes and entity IDs remain authoritative. Named-place embeds and geo JSON-LD are enabled for both branches on the owner-supplied evidence described below. Directions links remain accessible without JavaScript; maps load only after a click.

Gleem closing times are on the following day, including Friday's 01:00 closing. Camp Caesar closes at midnight. The schema expresses these as opening-day intervals with closing times earlier than the opening time. No postal code, price range, photos or reviews were supplied. Confirm the owner-provided details with the business if they change; no GBP changes are part of this work.

## Owner supplied full destination evidence (6 December brief, section 11)

The original brief explicitly includes full Google Maps named-place embed and directions URLs for both branches, with matching feature identifiers and destination coordinates. Gleem: 0x14f5c50068d062fb:0x4c1eacf13c6e3a4c; Camp Caesar: 0x14f5c5b9fcd8ee91:0xf4e2a0f36b76119e. The embed uses the supplied named-place URL, localized as requested. The Directions CTA uses the exact supplied directions link. Original secondary map links remain unchanged. The `mapCoordinatesVerified` flag means consistency with the owner-provided named-place source, not independent validation of Google's live listing or short-link redirect. Maps make no requests before click; external network is mocked in CI. Issue #130 remains open pending acceptance.
