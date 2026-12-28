import { describe, expect, it, vi } from "vitest";
import { resolveStandardHaircut, collectQuickNearestOptions, quickPlanMatchesSelection } from "./quick-nearest";
import type { BookingService, BookingPlan } from "@/lib/booking-api/types";
import type { NearestCatalogContext } from "./nearest-branch-search";

const standard=(id=1, overrides:Partial<BookingService>={}):BookingService=>({
 id,name:"Hair Cut",nameEn:"Hair Cut",nameAr:"حلاقة شعر",price:200,durationMinutes:30,categoryName:"Hair Cut",isBookableOnline:true,...overrides
});
const ctx=(code:string,services:BookingService[]):NearestCatalogContext=>({branchCode:code,branchName:code,timezone:"Africa/Cairo",status:"ok",catalog:{services,categories:[],mostPopular:null}});
const candidate=(code:string,businessDate:string,time:string,dayOffset:0|1)=>({branchCode:code,branchName:code,date:businessDate,businessDate,time,dayOffset,available:true});
describe("quick nearest regular haircut",()=>{
 it("accepts only unambiguous standard haircut, never similarly named paid upgrades",()=>{
  expect(resolveStandardHaircut([standard(), standard(2,{name:"Advanced Cut",nameEn:"Advanced Cut",nameAr:"قصة احترافية"}),standard(3,{name:"Haircut & Beard",nameEn:"Haircut & Beard",nameAr:"شعر ودقن"})])?.id).toBe(1);
  for(const s of [standard(2,{nameEn:"Advanced Cut"}),standard(2,{isBookableOnline:false}),standard(2,{isPackage:true}),standard(2,{groomContextOnly:true}),standard(2,{price:NaN})]){
   expect(resolveStandardHaircut([s])).toBeNull();
  }
  expect(resolveStandardHaircut([standard(),standard(2)])).toBeNull();
 });
 it("compares branch-specific IDs and prices by actual Cairo time and keeps overnight offset",async()=>{
  const load=vi.fn(async (contexts:readonly NearestCatalogContext[],ids:readonly number[])=>{
   const code=contexts[0].branchCode;
   return {slots:[code==="G"?candidate(code,"2026-12-28","01:15",1):candidate(code,"2026-12-29","00:30",0)],partial:false,failedBranchCodes:[]};
  });
  const result=await collectQuickNearestOptions([ctx("G",[standard()]),ctx("C",[standard(5,{price:220})])],"2026-12-28",load);
  expect(result.options.map(x=>[x.slot.branchCode,x.service.id,x.service.price])).toEqual([["C",5,220],["G",1,200]]);
  expect(result.partial).toBe(false);
  expect(load.mock.calls.map(c=>c[1])).toEqual([[1],[5]]);
 });
 it("does not claim globally earliest when any eligible branch is ambiguous or fails",async()=>{
  const result=await collectQuickNearestOptions([ctx("G",[standard()]),ctx("C",[standard(2),standard(3)])],"2026-12-28",async()=>({slots:[candidate("G","2026-12-28","11:15",0)],partial:false,failedBranchCodes:[]}));
  expect(result.partial).toBe(true);
  expect(result.options).toHaveLength(1);
 });
 it("requires exact authoritative service, branch, date and time before review; accepts changed price for explicit review",()=>{
  const slot=candidate("G","2026-12-28","11:15",0);
  const plan:BookingPlan={plan:[{serviceId:1,serviceName:"Hair Cut",empId:2,empName:"A",date:"2026-12-28",startTime:"11:15",endTime:"11:45",durationMinutes:30,price:220,bookingCode:""}],totalDurationMinutes:30,totalPrice:220,bookingCodes:[],branchCode:"G",planToken:"fixture",appointmentEvidence:{branchCode:"G",date:"2026-12-28",time:"11:15",dayOffset:0,totalPrice:220,totalDurationMinutes:30,serviceId:1,servicePrice:220,serviceDurationMinutes:30}};
  expect(quickPlanMatchesSelection(plan,"G",slot,1)).toBe(true);
  expect(quickPlanMatchesSelection({...plan,branchCode:"C"},"G",slot,1)).toBe(false);
  expect(quickPlanMatchesSelection({...plan,appointmentEvidence:{...plan.appointmentEvidence!,time:"12:00"}},"G",slot,1)).toBe(false);
  expect(quickPlanMatchesSelection({...plan,appointmentEvidence:undefined},"G",slot,1)).toBe(false);
  expect(quickPlanMatchesSelection({...plan,totalPrice:0},"G",slot,1)).toBe(false);
  expect(quickPlanMatchesSelection({...plan,appointmentEvidence:{...plan.appointmentEvidence!,dayOffset:1}},"G",slot,1)).toBe(false);
  expect(quickPlanMatchesSelection({...plan,plan:[{...plan.plan[0],serviceId:2}]},"G",slot,1)).toBe(false);
 });
});

it("excludes past quick options without suppressing a complete future result and passes the cutoff to search",async()=>{
 const cutoff=Date.parse("2026-12-28T12:00:00Z");
 const search=vi.fn(async()=>({slots:[candidate("G","2026-12-27","11:00",1),candidate("G","2026-12-28","13:00",0)],partial:false,failedBranchCodes:[]}));
 const result=await collectQuickNearestOptions([ctx("G",[standard()])],"2026-12-27",search,cutoff);
 expect(result.partial).toBe(false);
 expect(result.options.map(o=>o.slot.time)).toEqual(["13:00"]);
 expect(search).toHaveBeenCalledWith(expect.any(Array),[1],"2026-12-27",{notBefore:cutoff});
});
