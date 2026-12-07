// Test-only preload for the local Playwright server. Never load in production.
const fixtureOrigin = "https://cut-club-fixture.invalid";
const key = "synthetic-cut-club-browser-fixture-key-only";
const code = "CUT-" + "AB".repeat(12);
if (process.env.CUT_CLUB_BROWSER_FIXTURE !== "1" ||
    process.env.CUT_CLUB_CASHER_ORIGIN !== fixtureOrigin ||
    process.env.CUT_CLUB_BFF_SHARED_KEY !== key ||
    process.env.CUT_CLUB_PUBLIC_ORIGIN !== "https://127.0.0.1:3113") {
  throw new Error("CUT CLUB browser fixture requires exact synthetic configuration");
}
const originalFetch = globalThis.fetch;
const activated = new Set();
const validTokens = new Set(["A","B","C","D"].map(x => x.repeat(43)));
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json", "cache-control": "private, no-store" },
});
globalThis.fetch = async function(input, init) {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  const method = (init?.method || input?.method || "GET").toUpperCase();
  if (url.origin !== fixtureOrigin) {
    if (url.origin === "http://127.0.0.1:3114" && ["GET","HEAD"].includes(method)) return originalFetch(input, init);
    throw new Error("CUT CLUB fixture forbids non-fixture outbound fetch");
  }
  const headers = new Headers(init?.headers || input?.headers);
  const token = headers.get("x-cut-club-session");
  if (headers.get("authorization") !== "Bearer " + key || !validTokens.has(token))
    return json({ ok:false, code:"SESSION_REQUIRED" },401);
  if (url.pathname === "/api/public/cut-club/wallet" && method === "GET")
    return json({ ok:true, member:{
      displayName:"عضو اختبار",memberCode:"FIXTURE-MEMBER",tier:null,coins:250,
      promoCreditMinor:0,ownedVouchers:[],movements:[],upcomingBooking:null,
      completedVisits:2,linkStatus:"ACTIVE",
    }});
  if (url.pathname !== "/api/public/cut-club/referrals" || url.search)
    return json({ok:false},404);
  if (token === "D".repeat(43))
    return json({ok:false,code:"REFERRALS_DISABLED"},503);
  if (method === "POST") {
    if (init?.body !== undefined) return json({ok:false},400);
    activated.add(token);
  } else if (method !== "GET") return json({ok:false},405);
  const active = activated.has(token);
  return json({ok:true,referral:active
    ? {status:"ACTIVE",code,canActivate:false,summary:{successfulReferrals:3,availableRewards:2,usedRewards:1}}
    : {status:"NOT_ACTIVATED",code:null,canActivate:true,summary:{successfulReferrals:0,availableRewards:0,usedRewards:0}}});
};
