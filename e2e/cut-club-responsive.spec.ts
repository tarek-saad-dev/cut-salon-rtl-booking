import { expect, test, type Page } from "@playwright/test";

const viewports = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];
async function noOverflow(page: Page) {
  const delta = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(delta).toBeLessThanOrEqual(2);
}
for (const v of viewports) {
  test("CUT CLUB OTP login " + v.width + "x" + v.height, async ({ page }) => {
    await page.setViewportSize(v);
    await page.goto("/club", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /مكافآتك/ })).toBeVisible();
    await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
    await expect(page.getByRole("button", { name: "استمرار عبر واتساب" })).toBeVisible();
    await expect(page.locator("#cut-club-content")).toHaveCount(0);
    await expect(page.locator('[data-global-mobile-nav]')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await noOverflow(page);
  });
}
test("OTP UI permits six-digit paste, signup purpose and number editing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/club/auth/start", async route => {
    const body = route.request().postDataJSON();
    expect(body.phone).toBe("01557994946");
    expect(body.purpose).toBe("CUT_CLUB_SIGNUP");
    await route.fulfill({ status: 200, contentType: "application/json",
      body: JSON.stringify({ ok: true, resendAfterSec: 60 }) });
  });
  await page.goto("/club");
  await page.getByRole("button", { name: "حساب جديد" }).click();
  await page.getByLabel("رقم الموبايل").fill("01557994946");
  await page.getByRole("button", { name: "استمرار عبر واتساب" }).click();
  const input = page.getByLabel("كود التحقق المكوّن من 6 أرقام");
  await expect(input).toBeAttached();
  await input.fill("123456");
  await expect(input).toHaveValue("123456");
  await expect(page.getByRole("button", { name: "تأكيد ودخول" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "إرسال كود جديد" })).toBeDisabled();
  await page.getByRole("button", { name: /تعديل رقم الموبايل/ }).click();
  await expect(page.getByLabel("رقم الموبايل")).toHaveValue("01557994946");
  await noOverflow(page);
});
test("untrusted clientId and old bookmark never expose a wallet", async ({ page }) => {
  await page.goto("/club?clientId=12345&phone=01000000000", { waitUntil: "domcontentloaded" });
  await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
  expect(await page.content()).not.toContain("CUT-12345");
  await page.goto("/client/loyalty?clientId=123456", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/cut-club$/);
  await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
});
test("private club deep links require login and noindex", async ({ page }) => {
  for (const area of ["wallet", "rewards", "memberships", "challenges", "referrals", "profile"]) {
    await page.goto("/club/" + area, { waitUntil: "domcontentloaded" });
    await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
  await page.goto("/club/invalid-area");
  await expect(page.getByText(/404|not found/i)).toBeVisible();
});

/** Runs only against the isolated fixture server; real BFF and server-rendered gateway, synthetic upstream. */
const fixtureBase = "https://127.0.0.1:3113";
async function blockFixtureOutbound(page: Page) {
  await page.context().route("**/*", route => new URL(route.request().url()).origin === fixtureBase ? route.continue() : route.abort());
}
async function fixtureMember(page: Page, tokenChar: string) {
  const value = tokenChar.repeat(43);
  await page.context().addCookies([{
    name: "__Host-cutclub_session", value,
    url: fixtureBase + "/", secure: true, httpOnly: true, sameSite: "Strict",
  }]);
  expect(await page.context().cookies(fixtureBase)).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: "__Host-cutclub_session", value, domain: "127.0.0.1", path: "/", secure: true, httpOnly: true, sameSite: "Strict" }),
  ]));
}
async function gotoFixtureMember(page: Page, tokenChar: string) {
  const response = await page.goto("/club/referrals");
  expect((await response!.request().allHeaders()).cookie).toContain(`__Host-cutclub_session=${tokenChar.repeat(43)}`);
}
for (const [index, viewport] of [{width:360,height:640},{width:390,height:844},{width:1440,height:900}].entries()) {
  test("@referral-fixture explicit activation, counts, sharing and layout " + viewport.width, async ({page, context}) => {
    test.skip(!process.env.CUT_CLUB_BROWSER_TEST, "requires dedicated local fixture server");
    await page.setViewportSize(viewport);
    await blockFixtureOutbound(page);
    await context.grantPermissions(["clipboard-read","clipboard-write"], {origin:fixtureBase});
    await fixtureMember(page, ["A","B","C"][index]);
    const requests: string[] = [];
    page.on("request", req => { if (new URL(req.url()).pathname === "/api/club/referrals") requests.push(req.method()); });
    await gotoFixtureMember(page, ["A","B","C"][index]);
    const panel = page.getByRole("region",{name:"دعواتك وإحالاتك"});
    await expect(panel.getByText("كود الإحالة غير مفعّل.")).toBeVisible();
    expect(requests).toEqual(["GET"]);
    await noOverflow(page);
    const activation = panel.getByRole("button",{name:"تفعيل كود الإحالة"});
    await activation.click();
    const code = "CUT-" + "AB".repeat(12);
    await expect(panel.getByText(code,{exact:true})).toBeVisible();
    expect(requests).toEqual(["GET","POST"]);
    await expect(panel.getByRole("button",{name:"تفعيل كود الإحالة"})).toHaveCount(0);
    for (const [label,value] of [["الإحالات الناجحة","3"],["قسائم الإحالة المتاحة","2"],["قسائم الإحالة المستخدمة","1"]]) {
      await expect(panel.locator("dl > div").filter({hasText:label}).locator("dd")).toHaveText(value);
    }
    await panel.getByRole("button",{name:"نسخ الكود"}).click();
    await expect(panel.getByRole("button",{name:"تم النسخ"})).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
    const href = await panel.getByRole("link",{name:"مشاركة واتساب"}).getAttribute("href");
    const share = new URL(href!);
    expect(share.origin).toBe("https://wa.me");
    expect(share.searchParams.get("text")).toContain(code);
    await noOverflow(page);
  });
}
test("@referral-fixture disabled program and guest never show financial promises or send mutations", async ({page}) => {
  test.skip(!process.env.CUT_CLUB_BROWSER_TEST, "requires dedicated local fixture server");
  await page.setViewportSize({width:390,height:844});
  await blockFixtureOutbound(page);
  const mutations: string[] = [];
  page.on("request",req=>{if(new URL(req.url()).pathname==="/api/club/referrals" && req.method()!=="GET") mutations.push(req.method());});
  await page.goto("/club/referrals");
  await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
  await expect(page.getByText(/خصم 50%/)).toHaveCount(0);
  await fixtureMember(page,"D");
  await gotoFixtureMember(page, "D");
  const panel = page.getByRole("region",{name:"دعواتك وإحالاتك"});
  await expect(panel.getByRole("alert")).toBeVisible();
  await expect(panel.getByText(/خصم 50%/)).toHaveCount(0);
  await expect(panel.getByRole("button",{name:"تفعيل كود الإحالة"})).toHaveCount(0);
  await expect(panel.getByRole("link",{name:"مشاركة واتساب"})).toHaveCount(0);
  expect(mutations).toEqual([]);
  await noOverflow(page);
});

for(const [char,viewport] of [["E",{width:390,height:844}],["F",{width:1440,height:900}]] as const){
  test("@reward-fixture committed-but-lost purchase response and read-only recovery "+char,async({page})=>{
    test.skip(!process.env.CUT_CLUB_BROWSER_TEST,"requires dedicated local fixture server");
    await page.setViewportSize(viewport);await blockFixtureOutbound(page);await fixtureMember(page,char);
    const calls:{path:string;method:string}[]=[];
    page.on("request",req=>{const path=new URL(req.url()).pathname;if(path.startsWith("/api/club/rewards"))calls.push({path,method:req.method()});});
    const response=await page.goto("/club/rewards");
    expect((await response!.request().allHeaders()).cookie).toContain("__Host-cutclub_session="+char.repeat(43));
    const buy=page.getByRole("button",{name:"شراء ماسك وجه",exact:true});
    await expect(buy).toBeEnabled();
    await buy.click();
    await page.getByRole("button",{name:"حفظ طلب الشراء"}).click();
    const spend=page.getByRole("button",{name:"تنفيذ الشراء"});
    await expect(spend).toBeEnabled();
    expect(calls.filter(x=>x.path.endsWith("/purchase"))).toHaveLength(0);
    await spend.click();
    await page.getByRole("button",{name:"إعادة التحقق من الطلب"}).click();
    await page.getByRole("button",{name:"استرجاع إيصال الشراء"}).click();
    const receipt=page.getByRole("region",{name:"إيصال شراء المكافأة"});
    await expect(receipt.getByText("تم شراء المكافأة")).toBeVisible();
    const code="CUT-"+char.repeat(40);
    await expect(receipt.getByText(code,{exact:true})).toHaveCount(0);
    await receipt.getByRole("button",{name:"إظهار كود القسيمة"}).click();
    if(char==="E"){
      await expect(receipt.getByText(code,{exact:true})).toBeVisible();
      await receipt.getByRole("button",{name:"استلمت الكود — إغلاق الطلب"}).click();
    }else{
      await expect(receipt.getByRole("alert")).toContainText("القسيمة غير متاحة");
      await receipt.getByRole("button",{name:"إغلاق الطلب المؤكد"}).click();
    }
    await expect(page.getByRole("button",{name:"شراء ماسك وجه غير متاح حاليًا"})).toBeDisabled();
    await expect(page.getByText("٢٢٠ CC",{exact:true})).toBeVisible();
    expect(calls.filter(x=>x.path.endsWith("/purchase"))).toEqual([{path:"/api/club/rewards/purchase",method:"POST"}]);
    expect(calls.filter(x=>x.path.endsWith("/purchases"))).toEqual([{path:"/api/club/rewards/purchases",method:"GET"}]);
    expect(calls.filter(x=>x.path.endsWith("/voucher"))).toEqual([{path:"/api/club/rewards/voucher",method:"GET"}]);
    await noOverflow(page);
  });
}

for(const [char,viewport] of [["A",{width:360,height:640}],["B",{width:1440,height:900}]] as const){
 test("@referral-fixture dynamic reward balances stay session-owned and read-only "+char,async({page})=>{
  test.skip(!process.env.CUT_CLUB_BROWSER_TEST,"requires dedicated local fixture server");
  await page.setViewportSize(viewport);await blockFixtureOutbound(page);await fixtureMember(page,char);
  const calls:string[]=[];
  page.on("request",req=>{if(new URL(req.url()).pathname==="/api/club/referrals/rewards")calls.push(req.method());});
  await page.goto("/club?clientId=999&tenantId=foreign");
  const panel=page.getByRole("region",{name:"مكافآت الإحالات"});
  await expect(panel).toBeVisible();expect(calls).toEqual([]);
  const responsePromise=page.waitForResponse(r=>new URL(r.url()).pathname==="/api/club/referrals/rewards");
  await panel.getByRole("button",{name:"عرض مكافآت الإحالات"}).click();
  const res=await responsePromise;expect(res.status()).toBe(200);expect(res.headers()["cache-control"]).toContain("no-store");
  expect(res.headers()["access-control-allow-origin"]).toBeUndefined();
  const fmt=new Intl.NumberFormat("ar-EG",{maximumFractionDigits:2});
  await expect(panel.getByText(fmt.format(char==="A"?45:0)+" ج.م",{exact:true})).toBeVisible();
  await expect(panel.getByText(fmt.format(char==="A"?85.25:0)+" CC",{exact:true})).toBeVisible();
  if(char==="A")await expect(panel.getByText(fmt.format(25)+"%",{exact:true})).toBeVisible();
  else await expect(panel.getByText("لا توجد قسائم إحالات متاحة.")).toBeVisible();
  expect(calls).toEqual(["GET"]);
  await expect(panel.getByRole("button",{name:/شراء|صرف|استبدال/})).toHaveCount(0);
  await noOverflow(page);
 });
}
test("@referral-fixture dynamic reward guest, contradictory response and link-required",async({page})=>{
 test.skip(!process.env.CUT_CLUB_BROWSER_TEST,"requires dedicated local fixture server");
 await blockFixtureOutbound(page);await page.setViewportSize({width:390,height:844});
 await page.goto("/club");
 await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
 await expect(page.getByRole("region",{name:"مكافآت الإحالات"})).toHaveCount(0);
 const guest=await page.request.get(fixtureBase+"/api/club/referrals/rewards");
 expect(guest.status()).toBe(401);
 await fixtureMember(page,"C");await page.goto("/club");
 const panel=page.getByRole("region",{name:"مكافآت الإحالات"});
 const rejected=page.waitForResponse(r=>new URL(r.url()).pathname==="/api/club/referrals/rewards");
 await panel.getByRole("button",{name:"عرض مكافآت الإحالات"}).click();
 expect((await rejected).status()).toBe(502);
 await expect(panel.getByRole("alert")).toBeVisible();
 await expect(panel.getByText("قسائم خصم الإحالات")).toHaveCount(0);
 await fixtureMember(page,"D");await page.goto("/club");
 await panel.getByRole("button",{name:"عرض مكافآت الإحالات"}).click();
 await expect(panel.getByText("اربط عضويتك بسجل العميل لعرض المكافآت.")).toBeVisible();
 await expect(panel.getByText("رصيد الإحالات الترويجي",{exact:true})).toHaveCount(0);
 await noOverflow(page);
});
