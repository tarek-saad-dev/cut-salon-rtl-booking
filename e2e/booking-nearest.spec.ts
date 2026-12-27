import { expect, test } from "@playwright/test";
const origin="http://127.0.0.1:3113";
const fixture="https://seo-fixture.invalid";
const branches=[{branchCode:"GLEEM",branchName:"Fixture Gleem",timeZone:"Africa/Cairo"},{branchCode:"CAMP_CAESAR",branchName:"Fixture Camp Caesar",timeZone:"Africa/Cairo"}];
const service={id:902,serviceId:902,name:"Hair Cut",nameEn:"Hair Cut",nameAr:"حلاقة اختبار",price:237,durationMinutes:30,isBookableOnline:true,bookable:true,categoryId:"19",categoryName:"Hair Cut",categoryNameAr:"قص الشعر",categoryNameEn:"Hair Cut"};
const addon={...service,id:904,serviceId:904,name:"Face Mask",nameEn:"Face Mask",nameAr:"ماسك اختبار",price:50,durationMinutes:10,categoryId:"20",categoryName:"Skincare",categoryNameAr:"بشرة",categoryNameEn:"Skincare"};
const upgraded={...service,id:903,serviceId:903,name:"Advanced Cut",nameEn:"Advanced Cut",nameAr:"قص متقدم اختبار",price:330,durationMinutes:40};
const tomorrow=()=>{const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());return new Date(Date.parse(today+"T00:00:00Z")+86400000).toISOString().slice(0,10);};
for(const [width,partial,custom] of [[390,false,false],[1440,true,false],[320,false,true]] as const){
 test("nearest booking from both branches through explicit handoff "+width,async({page})=>{
  const date=tomorrow();const selectedServices=custom?[upgraded,addon]:[service];const catalog=custom?[service,upgraded,addon]:[service];const total=selectedServices.reduce((n,s)=>n+s.price,0);const duration=selectedServices.reduce((n,s)=>n+s.durationMinutes,0);const revised=custom?25:0;const reads:string[]=[];let planReads=0;const writes:string[]=[];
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
   if(method==="GET"&&path===supported[0])return json({ok:true,branches,services:catalog,employees:[],settings:{allowSpecificBarber:true,allowNearestBarber:true,slotIntervalMinutes:15,minNoticeMinutes:0,maxBookingDaysAhead:14}});
   if(method==="POST"&&path===supported[1])return json({ok:true,days:[],slotIntervalMinutes:15,generatedAtMs:Date.now()});
   const branch=url.searchParams.get("branchCode");
   if(method==="GET"&&path===supported[2]&&branches.some(b=>b.branchCode===branch)){
    if(partial&&branch==="CAMP_CAESAR")return json({ok:false},503);
    return json({ok:true,salon:{name:"CUT",timezone:"Africa/Cairo",currency:"EGP",bookingEnabled:true},settings:{allowNearestBarber:true,allowSpecificBarber:true,defaultMode:"nearest",slotIntervalMinutes:15,maxBookingDaysAhead:14,minNoticeMinutes:0}});
   }
   if(method==="GET"&&path===supported[3]&&branches.some(b=>b.branchCode===branch))return json({ok:true,categories:[{id:"19",name:"Hair Cut",nameAr:"قص الشعر",nameEn:"Hair Cut",sortOrder:10,services:custom?[service,upgraded]:[service]},...(custom?[{id:"20",name:"Skincare",nameAr:"بشرة",nameEn:"Skincare",sortOrder:20,services:[addon]}]:[])]});
   if(method==="GET"&&(path===supported[4]||path===supported[5])){
    expect(branch).toMatch(/^(GLEEM|CAMP_CAESAR)$/);
    expect(url.searchParams.get("serviceIds")).toBe(selectedServices.map(s=>s.id).join(","));
    expect(url.searchParams.get("mode")).toBe("nearest");
    reads.push(branch+":"+path);
    if(path===supported[4])return json({ok:true,days:[{date,available:true}]});
    expect(url.searchParams.get("date")).toBe(date);
    return json({ok:true,date,slots:[{time:branch==="CAMP_CAESAR"?"11:00":"12:00",dayOffset:0,available:true,durationMinutes:duration}]});
   }
   if(method==="POST"&&path===supported[6]&&!partial){
    const body=request.postDataJSON();planReads++;
    expect(body).toMatchObject({branchCode:"CAMP_CAESAR",date,time:"11:00",dayOffset:0,mode:"nearest",serviceIds:selectedServices.map(s=>s.id)});
    expect(body.customer.name).toBe("Fixture Customer");
    return json({ok:true,plan:{contractVersion:"booking-plan-v1",branch:branches[1],barber:{empId:901,nameEn:"Fixture Barber",nameAr:"حلاق اختبار"},date,time:"11:00",dayOffset:0,services:selectedServices.map((s,i)=>({serviceId:s.id,nameAr:s.nameAr,nameEn:s.nameEn,price:s.price+(i===0?revised:0),durationMinutes:s.durationMinutes+(i===0&&custom?5:0)})),totalDurationMinutes:duration+(custom?5:0),total:total+revised,planToken:"fixture_nearest_plan",planFingerprint:"fixture_nearest_fp"}});
   }
   if(!["GET","HEAD","OPTIONS"].includes(method))writes.push(method+" "+path);
   return route.abort();
  });
  await page.goto("/book?mode=nearest",{waitUntil:"domcontentloaded"});
  const finder=page.locator("[data-nearest-finder]");
  await expect(finder).toBeVisible();
  const services=finder.locator('[data-service-step="ready"]');
  await expect(services).toBeVisible();
  if(custom){
   await expect(services.locator("[data-visit-recommendations]")).toHaveCount(0);
   const search=services.getByRole("searchbox");
   await search.fill("Hair Cut");
   await services.locator('[data-service-search-results] [data-service-card="compact"]').filter({hasText:"Hair Cut"}).first().click();
   await expect(services.locator("[data-cart-mobile-summary]")).toContainText("237");
   const suggestions=services.locator("[data-visit-recommendations]");
   await expect(suggestions).toBeVisible();
   await suggestions.getByRole("button",{name:/Replace with Advanced Cut/}).click();
   await expect(services.locator("[data-cart-mobile-summary]")).toContainText("330");
   await suggestions.getByRole("checkbox",{name:/Face Mask/}).click();
   await expect(services.locator("[data-cart-mobile-summary]")).toContainText("380");
   await expect(suggestions.getByRole("checkbox",{name:/Face Mask/})).toHaveCount(0);
   const viewport=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:window.innerWidth}));
   expect(viewport.scroll).toBeLessThanOrEqual(viewport.width);
  }else{
   const card=services.locator('[data-service-card="popular"]').first();
   await expect(card).toBeVisible();
   await card.click();
  }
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
   await expect(review).toBeVisible();await expect(review).toContainText(String(total+revised));
   if(custom){await expect(review).toContainText('Price or duration updated');await expect(review).toContainText('355');}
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
for(const lang of ["en","ar"] as const){
 test("barber picker and selected identity follow language "+lang,async({page})=>{
  // Exact pre-058/059/060 V2 DTO shape: branchCodes, servicesByBranch, no rank or categorySortOrder.
  const employee={employeeId:901,name:"حلاق.اختبار",nameAr:"حلاق.اختبار",nameEn:"Fixture Barber",branchCodes:["GLEEM"],serviceIds:[902],displaySortOrder:1};
  const legacyService={serviceId:902,name:"Hair Cut",nameAr:"حلاقة اختبار",nameEn:"Hair Cut",price:237,durationMinutes:30,categoryId:"19",categoryNameAr:"قص الشعر",categoryNameEn:"Hair Cut",sortOrder:1,bookable:true};
  const mutationPaths:string[]=[];
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(language=>localStorage.setItem("cut-salon-lang",language),lang);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.route("**/*",async route=>{
   const req=route.request(),url=new URL(req.url()),method=req.method();
   if(url.origin===origin&&["GET","HEAD"].includes(method))return route.continue();
   if(url.origin!==fixture)return route.abort();
   const headers={"access-control-allow-origin":origin,"access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":req.headers()["access-control-request-headers"]||"content-type,accept","access-control-expose-headers":"x-booking-contract-version","x-booking-contract-version":"booking-public-v1"};
   const json=(body:object)=>route.fulfill({status:200,headers,json:body});
   if(method==="OPTIONS")return route.fulfill({status:204,headers});
   if(method==="GET"&&url.pathname==="/api/public/booking/v2/bootstrap")return json({ok:true,branches,servicesByBranch:{GLEEM:[legacyService],CAMP_CAESAR:[legacyService]},employees:[employee],settingsByBranch:{GLEEM:{allowSpecificBarber:true,allowNearestBarber:true,slotIntervalMinutes:15,minNoticeMinutes:0,maxBookingDaysAhead:14}}});
   if(method==="POST"&&url.pathname==="/api/public/booking/v2/availability")return json({ok:true,days:[],slotIntervalMinutes:15,generatedAtMs:Date.now()});
   if(["POST","PUT","PATCH","DELETE"].includes(method))mutationPaths.push(method+" "+url.pathname);
   return route.abort();
  });
  await page.goto("/book?mode=barber",{waitUntil:"domcontentloaded"});
  const expected=lang==="en"?"Fixture Barber":"حلاق اختبار";
  const row=page.getByRole("button",{name:new RegExp(expected)}).first();
  await expect(row).toBeVisible();
  await row.click();
  await expect(page).toHaveURL(/empId=901/);
  await expect(page.getByRole("heading",{level:1})).toContainText(expected);
  expect(mutationPaths).toEqual([]);
 });
}
