import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({getBookingConfig:vi.fn(),getServices:vi.fn(),getAvailableDays:vi.fn(),getAvailableSlots:vi.fn()}));
vi.mock("@/lib/booking-api/services",()=>({getBookingConfig:mocks.getBookingConfig,getServices:mocks.getServices}));
vi.mock("@/lib/booking-api/availability",()=>({getAvailableDays:mocks.getAvailableDays,getAvailableSlots:mocks.getAvailableSlots}));
import { loadNearestCatalogs, buildNearestServiceCatalog, searchNearestBranchSlots } from "../nearest-branch-search";

const gleem={branchCode:"GLEEM",branchName:"Gleem",timezone:"Africa/Cairo"};
const camp={branchCode:"CAMP_CAESAR",branchName:"Camp Caesar",timezone:"Africa/Cairo"};
const branches=[gleem,camp];
const svc=(id:number,price:number,durationMinutes=30)=>({id,name:"Service "+id,nameAr:null,nameEn:"Service "+id,price,durationMinutes,categoryId:"1",categoryName:"Hair",isBookableOnline:true});
const catalog=(services:ReturnType<typeof svc>[])=>({services,categories:[{id:"1",name:"Hair",nameAr:"قص الشعر",nameEn:"Hair",sortOrder:10,serviceCount:services.length,services}],mostPopular:null});
const config={salon:{bookingEnabled:true,timezone:"Africa/Cairo",currency:"EGP"},settings:{allowNearestBarber:true}};
beforeEach(()=>{
 vi.resetAllMocks();
 mocks.getBookingConfig.mockResolvedValue({data:config});
 mocks.getServices.mockImplementation(async (branchCode:string)=>({data:catalog(branchCode==="GLEEM"?[svc(1,100),svc(2,200),svc(3,50)]:[svc(1,100),svc(2,210),svc(4,80)])}));
});
describe("nearest search uses proven per-branch catalogs and availability",()=>{
 it("merges same-fact services without hiding branch-exclusive services, and excludes conflicting prices from all-branch mode",async()=>{
  const contexts=await loadNearestCatalogs(branches);
  const result=buildNearestServiceCatalog(contexts);
  expect(result.catalog.services.map(s=>s.id).sort()).toEqual([1,3,4]);
  expect(result.catalog.categories[0]).toMatchObject({id:"1",nameAr:"قص الشعر",sortOrder:10,serviceCount:3});
  expect(result.conflictingServiceIds).toEqual([2]);
  expect(result.partial).toBe(false);
  expect(result.serviceBranches[1].sort()).toEqual(["CAMP_CAESAR","GLEEM"]);
  expect(result.serviceBranches[3]).toEqual(["GLEEM"]);
 });
 it("queries exact selected service IDs only for proven eligible branches; keeps a failed branch partial",async()=>{
  const contexts=await loadNearestCatalogs(branches);
  mocks.getAvailableDays.mockResolvedValue({data:[{date:"2026-12-27",available:true}]});
  mocks.getAvailableSlots.mockImplementation(async ({branchCode}:{branchCode:string})=>{if(branchCode==="CAMP_CAESAR")throw Error("Unavailable");return {data:[{time:"11:00",available:true,dayOffset:0}]};});
  const both=await searchNearestBranchSlots(contexts,[1],"2026-12-27");
  expect(both.partial).toBe(true);expect(both.failedBranchCodes).toContain("CAMP_CAESAR");
  expect(both.slots.map(s=>[s.branchCode,s.businessDate,s.time])).toEqual([["GLEEM","2026-12-27","11:00"]]);
  mocks.getAvailableDays.mockClear();mocks.getAvailableSlots.mockClear();
  const only=await searchNearestBranchSlots(contexts,[3],"2026-12-27");
  expect(only.partial).toBe(false);
  expect(mocks.getAvailableDays).toHaveBeenCalledTimes(1);
  expect(mocks.getAvailableDays.mock.calls[0][0]).toMatchObject({branchCode:"GLEEM",serviceIds:[3],mode:"nearest"});
  expect(mocks.getAvailableSlots.mock.calls[0][0]).toMatchObject({branchCode:"GLEEM",serviceIds:[3],mode:"nearest",date:"2026-12-27"});
 });
 it("checks the next available day if the first day's results are overnight, so earlier next-day start is not missed",async()=>{
  const contexts=await loadNearestCatalogs([gleem]);
  mocks.getAvailableDays.mockResolvedValue({data:[{date:"2026-12-27",available:true},{date:"2026-12-28",available:true}]});
  mocks.getAvailableSlots.mockImplementation(async ({date}:{date:string})=>({data:date==="2026-12-27"?[{time:"01:00",dayOffset:1,available:true}]:[{time:"00:30",dayOffset:0,available:true}]}));
  const result=await searchNearestBranchSlots(contexts,[1],"2026-12-27");
  expect(result.slots.map(s=>[s.businessDate,s.time])).toEqual([["2026-12-28","00:30"],["2026-12-27","01:00"]]);
 });
 it("reports unproven catalog as partial rather than silently skipping, without running availability for it",async()=>{
  mocks.getServices.mockImplementation(async (branchCode:string)=>{if(branchCode==="CAMP_CAESAR")throw Error("Catalog unavailable");return {data:catalog([svc(1,100)])};});
  const contexts=await loadNearestCatalogs(branches);
  expect(buildNearestServiceCatalog(contexts).partial).toBe(true);
  mocks.getAvailableDays.mockResolvedValue({data:[]});
  const result=await searchNearestBranchSlots(contexts,[1],"2026-12-27");
  expect(result.partial).toBe(true);expect(result.failedBranchCodes).toContain("CAMP_CAESAR");
  expect(mocks.getAvailableDays).toHaveBeenCalledTimes(1);
 });
});

describe("quick nearest future-only search",()=>{
 const now=Date.parse("2026-12-28T12:00:00Z");
 const day=(date:string)=>({date,available:true});
 const slot=(time:string,dayOffset=0)=>({time,dayOffset,available:true});
 it("looks beyond past-only yesterday and today, and finds tomorrow without marking partial",async()=>{
  const contexts=await loadNearestCatalogs([gleem]);
  mocks.getAvailableDays.mockResolvedValue({data:["2026-12-27","2026-12-28","2026-12-29","2026-12-30"].map(day)});
  mocks.getAvailableSlots.mockResolvedValueOnce({data:[slot("11:00",1)]})
   .mockResolvedValueOnce({data:[slot("09:00")]})
   .mockResolvedValueOnce({data:[slot("13:00")]});
  const result=await searchNearestBranchSlots(contexts,[1],"2026-12-27",{notBefore:now});
  expect(result.slots.map(s=>[s.businessDate,s.time])).toEqual([["2026-12-29","13:00"]]);
  expect(result.partial).toBe(false);
  expect(mocks.getAvailableSlots.mock.calls.map(c=>c[0].date)).toEqual(["2026-12-27","2026-12-28","2026-12-29"]);
 });
 it("preserves the ordinary two-date search, and its past-inclusive results",async()=>{
  const contexts=await loadNearestCatalogs([gleem]);
  mocks.getAvailableDays.mockResolvedValue({data:["2026-12-27","2026-12-28","2026-12-29"].map(day)});
  mocks.getAvailableSlots.mockResolvedValue({data:[slot("09:00")]});
  const result=await searchNearestBranchSlots(contexts,[1],"2026-12-27");
  expect(result.slots.map(s=>s.businessDate)).toEqual(["2026-12-27","2026-12-28"]);
  expect(mocks.getAvailableSlots).toHaveBeenCalledTimes(2);
  expect(result.partial).toBe(false);
 });
 it("retains overnight candidates and checks their overlapping calendar date, filtering past slots",async()=>{
  const contexts=await loadNearestCatalogs([gleem]);
  mocks.getAvailableDays.mockResolvedValue({data:["2026-12-27","2026-12-28","2026-12-29"].map(day)});
  mocks.getAvailableSlots.mockResolvedValueOnce({data:[slot("11:00",1),slot("14:00",1)]})
   .mockResolvedValueOnce({data:[slot("13:00")]});
  const result=await searchNearestBranchSlots(contexts,[1],"2026-12-27",{notBefore:now});
  expect(result.slots.map(s=>[s.businessDate,s.time,s.dayOffset])).toEqual([["2026-12-28","13:00",0],["2026-12-27","14:00",1]]);
  expect(result.partial).toBe(false);
  expect(mocks.getAvailableSlots).toHaveBeenCalledTimes(2);
 });
 it("continues after a failed earlier day and retains genuinely partial evidence",async()=>{
  const contexts=await loadNearestCatalogs([gleem]);
  mocks.getAvailableDays.mockResolvedValue({data:["2026-12-27","2026-12-28","2026-12-29"].map(day)});
  mocks.getAvailableSlots.mockRejectedValueOnce(Error("Unavailable"))
   .mockResolvedValueOnce({data:[slot("09:00")]})
   .mockResolvedValueOnce({data:[slot("13:00")]});
  const result=await searchNearestBranchSlots(contexts,[1],"2026-12-27",{notBefore:now});
  expect(result.slots.map(s=>s.businessDate)).toEqual(["2026-12-29"]);
  expect(result.partial).toBe(true);
  expect(result.failedBranchCodes).toEqual(["GLEEM"]);
 });
 it("returns complete empty results when the entire available horizon contains only past slots",async()=>{
  const contexts=await loadNearestCatalogs([gleem]);
  mocks.getAvailableDays.mockResolvedValue({data:["2026-12-27","2026-12-28"].map(day)});
  mocks.getAvailableSlots.mockResolvedValue({data:[slot("09:00")]});
  const result=await searchNearestBranchSlots(contexts,[1],"2026-12-27",{notBefore:now});
  expect(result).toEqual({slots:[],partial:false,failedBranchCodes:[]});
 });
});
