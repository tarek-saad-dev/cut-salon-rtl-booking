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
const validTokens = new Set(["A","B","C","D","E","F"].map(x => x.repeat(43)));
const rewardAccounts = new Map(["E","F"].map((char,index)=>[char.repeat(43),{
  balance:250, intent:null, receipt:null, stock:1, inventoryId:800+index,
  requestKey:"12345678-1234-4123-8123-123456789ab"+index,
  voucherCode:"CUT-"+char.repeat(40), hideVoucher:char==="F",
}]));
function rewards(url,method,headers,init,token){
  const account=rewardAccounts.get(token);
  if(!account||url.search)return json({ok:false},404);
  const path=url.pathname.replace("/api/public/cut-club/rewards","");
  const fail=(status=409)=>json({ok:false,code:"REWARD_UNAVAILABLE"},status);
  const response=intent=>json({ok:true,intent});
  if(path===""&&method==="GET")return json({ok:true,balance:account.balance,purchaseEnabled:true,items:[{
    id:15,nameAr:"ماسك وجه",nameEn:"Face Mask",description:"خدمة تجريبية",
    priceCoins:30,serviceId:39,stockState:account.stock?"available":"out_of_stock",
    expiresAfterDays:30,canAfford:account.balance>=30,serviceMappingReady:true,
    purchaseAvailable:account.stock===1&&account.balance>=30,
  }]});
  let body;
  if(method==="POST"){try{body=JSON.parse(init.body);}catch{return fail(400);}}
  if(path==="/intent"){
    if(method==="GET")return response(account.intent??{status:"NONE"});
    if(method!=="POST")return fail(405);
    if(body.action==="prepare"&&body.itemId===15&&body.expectedCoins===30&&account.stock&&!account.intent){
      account.intent={status:"PENDING",requestKey:account.requestKey,itemId:15,expectedCoins:30,
        consentExpiresAtUtc:"2030-01-01T00:00:00.000Z"};
      return response(account.intent);
    }
    if(body.action==="acknowledge"&&body.requestKey===account.requestKey&&account.intent?.status==="COMMITTED"){
      account.intent=null;return response({status:"ACKNOWLEDGED"});
    }
    return fail();
  }
  if(path==="/purchase"&&method==="POST"){
    if(account.intent?.status!=="PENDING"||body.idempotencyKey!==account.requestKey||body.itemId!==15||body.expectedCoins!==30||!account.stock)return fail();
    account.balance-=30;account.stock=0;account.intent.status="COMMITTED";
    account.receipt={itemId:15,inventoryId:account.inventoryId,coinsCharged:30,balanceAfter:account.balance,createdAtUtc:"2026-12-07T00:00:00.000Z"};
    // Deliberate post-commit transport failure; a second purchase is rejected.
    return fail(503);
  }
  if(path==="/purchases"&&method==="GET"){
    const requested=headers.get("x-cut-club-request-key");
    if(requested)return json(account.receipt&&requested===account.requestKey?
      {ok:true,status:"COMMITTED",receipt:account.receipt}:{ok:true,status:"UNCONFIRMED"});
    return json({ok:true,receipts:account.receipt?[account.receipt]:[]});
  }
  if(path==="/voucher"&&method==="GET"){
    if(!account.receipt||account.hideVoucher||headers.get("x-cut-club-inventory-id")!==String(account.inventoryId))return fail(404);
    return json({ok:true,voucher:{inventoryId:account.inventoryId,voucherCode:account.voucherCode}});
  }
  return fail(404);
}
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
  if (url.pathname === "/api/public/cut-club/rewards" || url.pathname.startsWith("/api/public/cut-club/rewards/"))
    return rewards(url,method,headers,init,token);
  if (url.pathname === "/api/public/cut-club/referrals/rewards") {
    if (method !== "GET" || url.search || init?.body !== undefined)
      return json({ok:false,code:"REWARD_PURCHASE_NOT_RELEASED"},403);
    const empty={coins:0,promoCreditMinor:0,creditEarnedMinor:0,creditSpentMinor:0,vouchers:[],financiallyEnabled:false};
    if(token==="A".repeat(43))return json({ok:true,status:"ACTIVE",rewards:{
      coins:85.25,promoCreditMinor:4500,creditEarnedMinor:7500,creditSpentMinor:3000,
      vouchers:[{voucherId:8,discountBps:2500,source:"PROGRAM",redemptionEnabled:false}],financiallyEnabled:false}});
    if(token==="B".repeat(43))return json({ok:true,status:"ACTIVE",rewards:empty});
    if(token==="C".repeat(43))return json({ok:true,status:"ACTIVE",rewards:{...empty,promoCreditMinor:1}});
    if(token==="D".repeat(43))return json({ok:true,status:"LINK_REQUIRED",rewards:null});
    return json({ok:false,code:"SESSION_REQUIRED"},401);
  }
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
