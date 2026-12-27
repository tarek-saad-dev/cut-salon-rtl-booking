import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mapBootstrapServices } from "./catalogMap";

describe("Booking V2 authoritative category metadata", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_BOOKING_API_BASE_URL", "https://example.test");
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    const {cacheClear} = await import("./cache");
    cacheClear();
  });

  it("retains configured booking recommendations through bootstrap parsing and UI mapping", async () => {
    const raw = {ok:true,servicesByBranch:{GLEEM:[
      {serviceId: 1,name:"First",price:100,durationMinutes:30,bookable:true,bookingRecommendationRank:2},
      {serviceId: 2,name:"Invalid",price:80,durationMinutes:15,bookable:true,bookingRecommendationRank:"1"},
      {serviceId: 3,name:"Hidden",price:90,durationMinutes:20,bookable:false,bookingRecommendationRank:1},
    ]}};
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(raw),{headers:{"content-type":"application/json"}})));
    const {getBookingBootstrap}=await import("./api");
    const mapped=mapBootstrapServices(await getBookingBootstrap({force:true}));
    expect(mapped.services.map(s=>[s.id,s.bookingRecommendationRank,s.price,s.durationMinutes])).toEqual([[1,2,100,30],[2,undefined,80,15]]);
  });

  it("preserves server category IDs and both language labels through the actual bootstrap reader", async () => {
    const raw = { ok:true, servicesByBranch: { GLEEM: [
      {serviceId: 15, name:"Argan", nameAr:"أرجان", price:700, durationMinutes:60, categoryId:"17", categorySortOrder:10, categoryNameAr:"بروتين الشعر", categoryNameEn:"Hair Protein", sortOrder:1, bookable:true},
      {serviceId: 16, name:"Organic", price:850, durationMinutes:60, categoryId:"17", categoryNameAr:"بروتين الشعر", categoryNameEn:"Hair Protein", sortOrder:2, bookable:true},
      {serviceId: 21, name:"Wax", price:100, durationMinutes:10, categoryId:"31", categorySortOrder:20, categoryNameAr:"إزالة الشعر", categoryNameEn:"Waxing", sortOrder:1, bookable:true},
      {serviceId: 22, name:"Threading", price:50, durationMinutes:5, categoryId:"32", categorySortOrder:30, categoryNameAr:"إزالة الشعر", categoryNameEn:"Threading", sortOrder:1, bookable:true},
      {serviceId: 99, name:"Hidden", price:1, durationMinutes:1, categoryId:"31", categoryNameAr:"إزالة الشعر", categoryNameEn:"Waxing", bookable:false},
    ]}};
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify(raw),{headers:{"content-type":"application/json"}})));
    const {getBookingBootstrap}=await import("./api");
    const boot=await getBookingBootstrap({force:true});
    const mapped=mapBootstrapServices(boot);
    expect(mapped.categories.map(c=>({id:c.id,ar:c.nameAr,en:c.nameEn,count:c.serviceCount}))).toEqual([
      {id:"17",ar:"بروتين الشعر",en:"Hair Protein",count:2},
      {id:"31",ar:"إزالة الشعر",en:"Waxing",count:1},
      {id:"32",ar:"إزالة الشعر",en:"Threading",count:1},
    ]);
    expect(mapped.services.map(s=>[s.id,s.categoryId,s.price,s.durationMinutes])).toEqual([
      [15,"17",700,60],[16,"17",850,60],[21,"31",100,10],[22,"32",50,5],
    ]);
  });

  it('honors explicit admin ranks rather than category IDs or input order', () => {
    const rows = [
      {id:10,name:'A',price:10,durationMinutes:5,categoryName:'A',categoryId:'1',categorySortOrder:30,isBookableOnline:true},
      {id:20,name:'B',price:10,durationMinutes:5,categoryName:'B',categoryId:'99',categorySortOrder:10,isBookableOnline:true},
      {id:30,name:'C',price:10,durationMinutes:5,categoryName:'C',categoryId:'2',categorySortOrder:20,isBookableOnline:true},
    ];
    const boot = {services:rows} as Parameters<typeof mapBootstrapServices>[0];
    expect(mapBootstrapServices(boot).categories.map(c=>c.id)).toEqual(['99','2','1']);
  });
});
