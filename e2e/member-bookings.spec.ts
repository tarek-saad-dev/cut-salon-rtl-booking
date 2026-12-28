import { expect,test } from "@playwright/test";
const origin="http://127.0.0.1:3112";
const fixture={
  code:"BK-ABCD",status:"confirmed",statusLabel:"Confirmed",statusLabelAr:"مؤكد",
  branch:{branchCode:"GLEEM",branchName:"جليم",address:null,phone:null},
  barber:{empId:7,nameAr:"عمر",nameEn:"Omar",imageUrl:null},
  workDate:"2027-01-01",calendarDate:"2027-01-02",time:"00:30",dayOffset:1,
  startDateTime:"2027-01-01T22:30:00.000Z",endDateTime:"2027-01-01T23:00:00.000Z",
  dateSource:"canonical",services:[{serviceId:1,nameAr:"حلاقة شعر",nameEn:"Hair Cut",price:237,durationMinutes:30,snapshotSource:"booking_detail"}],
  totalDurationMinutes:30,serviceSubtotal:237,currency:"EGP",priceBasis:"BOOKING_SERVICE_SNAPSHOT",
  canCancel:false,canReschedule:false,actionAvailability:{cancel:"CONTACT_RECEPTION",reschedule:"CONTACT_RECEPTION"}
};
const camp={...fixture,code:"BK-EFGH",branch:{...fixture.branch,branchCode:"CAMP_CAESAR",branchName:"كامب شيزار"},calendarDate:"2027-01-01",dayOffset:0,time:"23:00",startDateTime:"2027-01-01T21:00:00.000Z",endDateTime:"2027-01-01T21:30:00.000Z"};
for(const lang of ["ar","en"] as const){
 test("signed account auto-loads only session-owned fixtures and supports reauth/retry "+lang,async({page,context})=>{
  const ar=lang==="ar";
  let mode:"ready"|"guest"|"error"|"link"|"empty"="ready";
  let starts=0,verifies=0,upcoming=0,unexpected=0;
  await page.setViewportSize({width:ar?390:1440,height:844});
  await page.addInitScript(l=>localStorage.setItem("cut-salon-lang",l),lang);
  await context.route("**/*",async route=>{
   const req=route.request(),url=new URL(req.url());
   const json=(body:unknown,status=200)=>route.fulfill({status,json:body});
   if(url.origin!==origin){return route.abort();}
   if(url.pathname==="/api/club/booking/upcoming"&&req.method()==="GET"){
    upcoming++;expect(url.search).toBe("");
    if(mode==="guest")return json({ok:false,code:"SESSION_REQUIRED"},401);
    if(mode==="link")return json({ok:false,code:"ACCOUNT_LINK_REQUIRED"},409);
    if(mode==="error")return json({ok:false,code:"APPOINTMENTS_UNAVAILABLE"},503);
    if(mode==="empty")return json({ok:true,bookings:[],meta:{count:0,hasMore:false}});
    return json({ok:true,bookings:[fixture,camp],meta:{count:2,hasMore:false}});
   }
   if(url.pathname==="/api/club/auth/start"&&req.method()==="POST"){starts++;return json({ok:true,resendAfterSec:60});}
   if(url.pathname==="/api/club/auth/verify"&&req.method()==="POST"){verifies++;mode="ready";return json({ok:true,status:"ACTIVE"});}
   if(url.pathname.includes("/api/")&&!["GET","HEAD"].includes(req.method())){unexpected++;return route.abort();}
   if(url.pathname.includes("/api/public/booking")){unexpected++;return route.abort();}
   return ["GET","HEAD"].includes(req.method())?route.continue():route.abort();
  });
  await page.goto("/booking");
  const cards=page.getByTestId("member-booking-card");
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText("BK-EFGH");
  await expect(cards.first()).toContainText(ar?"كامب شيزار":"Camp Caesar");
  await expect(cards.last()).toContainText(ar?"جليم":"Gleem");
  await expect(cards.last()).toContainText("237");
  await expect(page.getByRole("button",{name:ar?"إلغاء":"Cancel",exact:true}).first()).toBeDisabled();
  await expect(page.getByRole("button",{name:ar?"تعديل":"Reschedule",exact:true}).first()).toBeDisabled();
  await expect(page.locator("main header")).toHaveCount(0);
  await expect(page.locator("header:visible")).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
  expect(upcoming).toBeGreaterThan(0);
  mode="error";await page.getByRole("button",{name:ar?"تحديث":"Refresh",exact:true}).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(ar?"تعذر":"could not");
  await expect(cards).toHaveCount(0);
  mode="link";await page.getByRole("button",{name:ar?"إعادة المحاولة":"Try again"}).click();
  await expect(page.getByText(ar?"الحساب يحتاج ربط البيانات":"Account link required")).toBeVisible();
  mode="empty";await page.getByRole("button",{name:ar?"إعادة المحاولة":"Try again"}).click();
  await expect(page.getByText(ar?"مفيش حجوزات قادمة.":"You have no upcoming appointments.")).toBeVisible();
  mode="guest";await page.getByRole("button",{name:ar?"تحديث":"Refresh",exact:true}).click();
  await expect(cards).toHaveCount(0);
  await page.getByRole("button",{name:ar?"تسجيل الدخول":"Sign in",exact:true}).click();
  await page.locator("#cutclub-phone").fill("01000000000");
  await page.getByRole("button",{name:ar?"استمرار عبر واتساب":"Continue via WhatsApp"}).click();
  await expect(page.locator("#cutclub-otp")).toBeVisible();
  expect(verifies).toBe(0);
  await page.locator("#cutclub-otp").fill("123456");
  await page.getByRole("button",{name:ar?"تأكيد ودخول":"Verify and sign in"}).click();
  await expect(cards).toHaveCount(2);
  expect(new URL(page.url()).pathname).toBe("/booking");
  expect(starts).toBe(1);expect(verifies).toBe(1);expect(unexpected).toBe(0);
  await page.getByRole("button",{name:ar?"البحث بكود حجز سابق":"Look up a booking by code"}).click();
  await expect(cards).toHaveCount(0);
  await page.locator("#lookup-code").fill("BK-QRST");
  await page.locator("form button[type=submit]").click();
  await expect(page.locator("#lookup-phone")).toHaveCount(0);
  expect(unexpected).toBe(0);
 });
}
