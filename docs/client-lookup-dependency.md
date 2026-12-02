# Client lookup dependency

The account page calls the configured Casher public origin at `GET /api/client/lookup?mobile=...`; this repository no longer contains that route or its current backend contract. The request supplies no explicit tenant or branch and puts the phone in the query string, as required by the existing GET contract. A private request body requires a supported backend endpoint; do not log these URLs. Before release, the Casher owner must confirm how this endpoint resolves the CUT tenant, that a missing or invalid tenant cannot return `200 { ok: true, found: false }`, and that Egyptian local and international numbers match the same record. If those guarantees do not hold, Casher must fix its tenant routing or return an unambiguous error; the frontend cannot infer a missing client safely from that response alone.

No supported general ERP customer registration API is established here. CUT CLUB signup creates a verified membership, not necessarily a linked ERP customer; linking can require staff review. Booking remains available without joining the club.

The existing legacy account lookup and profile update use a phone number without OTP. This change does not alter that authorization model; it requires a separate security review.
