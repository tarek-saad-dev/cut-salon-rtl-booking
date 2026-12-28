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

for(const lang of ["ar","en"] as const){
 test("signed booking actions require authoritative flags and explicit confirmation "+lang,async({page,context})=>{
  const ar=lang==="ar",t=(a:string,e:string)=>ar?a:e;
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(l=>localStorage.setItem("cut-salon-lang",l),lang);
  let records=[
    {...fixture,canCancel:false,canReschedule:true,actionAvailability:{cancel:"AVAILABLE",reschedule:"AVAILABLE"}},
    {...camp,canCancel:true,canReschedule:false,actionAvailability:{cancel:"AVAILABLE",reschedule:"CONTACT_RECEPTION"}},
  ];
  const previews:Record<string,unknown>[]=[];
  const confirms:Record<string,unknown>[]=[];
  const cancels:Record<string,unknown>[]=[];
  let otherMutations=0;
  await context.route("**/*",async route=>{
    const req=route.request(),url=new URL(req.url());
    const json=(body:unknown,status=200)=>route.fulfill({status,json:body});
    if(url.origin!==origin)return route.abort();
    if(url.pathname==="/api/club/booking/upcoming"&&req.method()==="GET"){
      expect(url.search).toBe("");return json({ok:true,bookings:records,meta:{count:records.length,hasMore:false}});
    }
    if(url.pathname==="/api/club/booking/cancel"&&req.method()==="POST"){
      const body=req.postDataJSON() as Record<string,unknown>;cancels.push(body);
      expect(Object.keys(body).sort()).toEqual(["code","requestId"]);expect(body.code).toBe(camp.code);expect(url.search).toBe("");
      if(cancels.length===1)return json({ok:false,code:"ACTION_UNAVAILABLE"},503);
      records=records.filter(b=>b.code!==camp.code);
      return json({ok:true,cancellation:{code:camp.code,status:"cancelled",cancelledAt:"2027-01-01T12:00:00.000Z",idempotentReplay:true}});
    }
    if(url.pathname==="/api/club/booking/reschedule"&&req.method()==="POST"){
      const body=req.postDataJSON() as Record<string,unknown>;expect(url.search).toBe("");
      expect(body.code).toBe(fixture.code);
      if(body.action==="preview"){
        previews.push(body);expect(Object.keys(body).sort()).toEqual(["action","code","dayOffset","time","workDate"]);
        if(previews.length===1)return json({ok:false,code:"ACTION_REQUIRES_RECEPTION"},409);
        return json({ok:true,preview:{code:fixture.code,date:body.workDate,time:body.time,dayOffset:body.dayOffset,durationMinutes:30,offerToken:"fixture-offer-"+previews.length,expiresAtMs:Date.now()+60000}});
      }
      confirms.push(body);expect(Object.keys(body).sort()).toEqual(["action","code","offerToken","requestId"]);
      if(confirms.length===1)return json({ok:false,code:"ACTION_REQUIRES_RECEPTION"},409);
      const latest=previews.at(-1)!;
      records=records.map(b=>b.code===fixture.code?{...b,workDate:String(latest.workDate),calendarDate:"2027-01-04",time:String(latest.time),dayOffset:Number(latest.dayOffset),startDateTime:"2027-01-03T22:15:00.000Z",endDateTime:"2027-01-03T22:45:00.000Z"}:b);
      return json({ok:true,reschedule:{code:fixture.code,status:"confirmed",date:latest.workDate,time:latest.time,dayOffset:latest.dayOffset,idempotentReplay:false}});
    }
    if(url.pathname.includes("/api/")&&!["GET","HEAD"].includes(req.method())){otherMutations++;return route.abort();}
    return ["GET","HEAD"].includes(req.method())?route.continue():route.abort();
  });
  await page.goto("/booking");
  const moved=page.getByTestId("member-booking-card").filter({hasText:fixture.code});
  const cancelled=page.getByTestId("member-booking-card").filter({hasText:camp.code});
  await expect(moved).toBeVisible();await expect(cancelled).toBeVisible();
  await expect(moved.getByRole("button",{name:t("إلغاء","Cancel"),exact:true})).toBeDisabled();
  await expect(cancelled.getByRole("button",{name:t("تعديل","Reschedule"),exact:true})).toBeDisabled();
  const enterMove=async()=>{
    await moved.getByRole("button",{name:t("تعديل","Reschedule"),exact:true}).click();
    await moved.getByLabel(t("يوم عمل الفرع","Salon business day")).fill("2027-01-03");
    await moved.getByLabel(t("الوقت بتوقيت القاهرة","Time in Cairo")).fill("00:15");
  };
  await enterMove();
  expect(previews).toHaveLength(0);expect(confirms).toHaveLength(0);
  await moved.getByRole("button",{name:t("تحقق من الموعد","Check availability")}).click();
  await expect(moved.getByRole("alert")).toBeVisible();
  expect(confirms).toHaveLength(0);
  await moved.getByRole("button",{name:t("تحقق من الموعد","Check availability")}).click();
  await expect(moved.getByTestId("member-reschedule-offer")).toBeVisible();
  expect(confirms).toHaveLength(0);
  await moved.getByRole("button",{name:t("تأكيد الموعد الجديد","Confirm new time")}).click();
  await expect(page.getByText(t("تعذر تنفيذ الإجراء. راجع الحجوزات المحدثة أو تواصل مع الاستقبال.","This action could not be completed. Review refreshed bookings or contact reception."))).toBeVisible();
  await expect(moved).toBeVisible();await expect(moved).toContainText("12:30");
  await enterMove();
  await moved.getByRole("button",{name:t("تحقق من الموعد","Check availability")}).click();
  await expect(moved.getByTestId("member-reschedule-offer")).toContainText("4");
  expect(confirms).toHaveLength(1);
  await moved.getByRole("button",{name:t("تأكيد الموعد الجديد","Confirm new time")}).click();
  await expect(page.getByText(t("تم تأكيد الموعد الجديد من السيستم.","New time confirmed by the booking system."))).toBeVisible();
  await expect(moved).toContainText("12:15");
  await expect(moved).toContainText(t("حلاقة شعر","Hair Cut"));await expect(moved).toContainText("237");
  await cancelled.getByRole("button",{name:t("إلغاء","Cancel"),exact:true}).click();
  expect(cancels).toHaveLength(0);
  await cancelled.getByRole("button",{name:t("تأكيد الإلغاء","Confirm cancellation"),exact:true}).click();
  await expect(cancelled.getByRole("button",{name:t("أعد نفس الطلب","Retry same request")})).toBeVisible();
  await expect(cancelled).toBeVisible();
  await cancelled.getByRole("button",{name:t("أعد نفس الطلب","Retry same request")}).click();
  await expect(page.getByText(t("تم تأكيد إلغاء الحجز من السيستم.","Cancellation confirmed by the booking system."))).toBeVisible();
  await expect(cancelled).toHaveCount(0);await expect(moved).toHaveCount(1);
  expect(cancels).toHaveLength(2);expect(cancels[0]).toEqual(cancels[1]);
  expect(otherMutations).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy();
 });
}
