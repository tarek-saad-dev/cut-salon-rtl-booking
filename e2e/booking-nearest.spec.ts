import { expect, test } from "@playwright/test";
const origin="http://127.0.0.1:3113";
const fixture="https://seo-fixture.invalid";
const branches=[{branchCode:"GLEEM",branchName:"Fixture Gleem",timeZone:"Africa/Cairo"},{branchCode:"CAMP_CAESAR",branchName:"Fixture Camp Caesar",timeZone:"Africa/Cairo"}];
const service={id:902,serviceId:902,name:"Hair Cut",nameEn:"Hair Cut",nameAr:"حلاقة اختبار",price:237,durationMinutes:30,isBookableOnline:true,bookable:true,categoryId:"19",categoryName:"Hair Cut",categoryNameAr:"قص الشعر",categoryNameEn:"Hair Cut"};
const tomorrow=()=>{const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());return new Date(Date.parse(today+"T00:00:00Z")+86400000).toISOString().slice(0,10);};
for(const [width,partial] of [[390,false],[1440,true]] as const){
 test("nearest booking from both branches through explicit handoff "+width,async({page})=>{
  const date=tomorrow();const reads:string[]=[];let planReads=0;const writes:string[]=[];
  await page.setViewportSize({width,height:844});
  await page.addInitScript(()=>localStorage.setItem("cut-salon-lang","en"));
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.route("**/*",async route=>{
   const request=route.request(),url=new URL(request.url()),method=request.method(),path=url.pathname;
   if(url.origin===origin&&["GET","HEAD"].includes(method))return route.continue();
   if(url.origin!==fixture)return route.abort();
   const headers={"access-control-allow-origin":origin,"access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":request.headers()["access-control-request-headers"]||"content-type,accept","access-control-expose-headers":"x-booking-contract-version","x-booking-contract-version":"booking-public-v1"};
   const json=(body:object,status=200)=>route.fulfill({status,headers,json:body});
   const supported=["/api/public/booking/v2/bootstrap","/api/public/booking/v2/availability","/api/public/booking/config","/api/public/booking/services","/api/public/booking/available-days","/api/public/booking/available-slots","/api/public/booking/plan"];
   if(method==="OPTIONS"&&supported.includes(path))return route.fulfill({status:204,headers});
   if(method==="GET"&&path===supported[0])return json({ok:true,branches,services:[service],employees:[],settings:{allowSpecificBarber:true,allowNearestBarber:true,slotIntervalMinutes:15,minNoticeMinutes:0,maxBookingDaysAhead:14}});
   if(method==="POST"&&path===supported[1])return json({ok:true,days:[],slotIntervalMinutes:15,generatedAtMs:Date.now()});
   const branch=url.searchParams.get("branchCode");
   if(method==="GET"&&path===supported[2]&&branches.some(b=>b.branchCode===branch)){
    if(partial&&branch==="CAMP_CAESAR")return json({ok:false},503);
    return json({ok:true,salon:{name:"CUT",timezone:"Africa/Cairo",currency:"EGP",bookingEnabled:true},settings:{allowNearestBarber:true,allowSpecificBarber:true,defaultMode:"nearest",slotIntervalMinutes:15,maxBookingDaysAhead:14,minNoticeMinutes:0}});
   }
   if(method==="GET"&&path===supported[3]&&branches.some(b=>b.branchCode===branch))return json({ok:true,categories:[{id:"19",name:"Hair Cut",nameAr:"قص الشعر",nameEn:"Hair Cut",sortOrder:10,services:[service]}]});
   if(method==="GET"&&(path===supported[4]||path===supported[5])){
    expect(branch).toMatch(/^(GLEEM|CAMP_CAESAR)$/);
    expect(url.searchParams.get("serviceIds")).toBe("902");
    expect(url.searchParams.get("mode")).toBe("nearest");
    reads.push(branch+":"+path);
    if(path===supported[4])return json({ok:true,days:[{date,available:true}]});
    expect(url.searchParams.get("date")).toBe(date);
    return json({ok:true,date,slots:[{time:branch==="CAMP_CAESAR"?"11:00":"12:00",dayOffset:0,available:true,durationMinutes:30}]});
   }
   if(method==="POST"&&path===supported[6]&&!partial){
    const body=request.postDataJSON();planReads++;
    expect(body).toMatchObject({branchCode:"CAMP_CAESAR",date,time:"11:00",dayOffset:0,mode:"nearest",serviceIds:[902]});
    expect(body.customer.name).toBe("Fixture Customer");
    return json({ok:true,plan:{contractVersion:"booking-plan-v1",branch:branches[1],barber:{empId:901,nameEn:"Fixture Barber",nameAr:"حلاق اختبار"},date,time:"11:00",dayOffset:0,services:[{serviceId:902,nameAr:service.nameAr,nameEn:service.nameEn,price:237,durationMinutes:30}],totalDurationMinutes:30,total:237,planToken:"fixture_nearest_plan",planFingerprint:"fixture_nearest_fp"}});
   }
   if(!["GET","HEAD","OPTIONS"].includes(method))writes.push(method+" "+path);
   return route.abort();
  });
  await page.goto("/book?mode=nearest",{waitUntil:"domcontentloaded"});
  const finder=page.locator("[data-nearest-finder]");
  await expect(finder).toBeVisible();
  const services=finder.locator('[data-service-step="ready"]');
  await expect(services).toBeVisible();
  const card=services.locator('[data-service-card="popular"]').first();
  await expect(card).toBeVisible();
  await card.click();
  await services.locator("[data-cart-continue]:visible").click();
  const results=finder.locator("[data-nearest-results]");
  await expect(results).toBeVisible();
  if(partial){
   await expect(results).toContainText("Some branches could not be checked");
   await expect(results.locator("[data-nearest-slot]")).toHaveCount(1);
   await expect(results.locator("[data-nearest-slot]")).toHaveAttribute("data-nearest-slot","GLEEM");
   await expect(results).not.toContainText("Earliest available");
   await finder.getByRole("button",{name:"Choose a branch instead"}).click();
   await expect(page).toHaveURL(/mode=branch/);
   await expect(finder).toHaveCount(0);
  }else{
   await expect(results.locator("[data-nearest-slot]")).toHaveCount(2);
   await expect(results.locator("[data-nearest-slot]").first()).toHaveAttribute("data-nearest-slot","CAMP_CAESAR");
   await results.locator("[data-nearest-slot]").first().click();
   const details=page.locator('[data-book-step="details"]');
   await expect(details).toBeVisible();
   await details.locator("#o2-phone").fill("01000000000");await details.locator("#o2-name").fill("Fixture Customer");
   await details.getByRole("button",{name:/Send WhatsApp code|Continue to review/}).click();
   const review=page.locator('[data-booking-surface="review"]');
   await expect(review).toBeVisible();await expect(review).toContainText("237");
   await review.locator('[data-review-row="appointment"] button').click();
   await expect(finder).toBeVisible();
   expect(planReads).toBe(1);
  }
  expect(reads.some(x=>x.startsWith("GLEEM:"))).toBeTruthy();
  expect(reads.some(x=>x.startsWith("CAMP_CAESAR:"))).toBe(!partial);
  expect(writes).toEqual([]);
  // Do not click confirm/create. All external and unmatched mutation traffic is blocked.
 });
}