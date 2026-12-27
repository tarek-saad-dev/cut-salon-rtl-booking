import { describe, expect, it } from "vitest";
import { summarizeNearestBranchSlots } from "../nearest-branch-comparison";

const gleem={branchCode:"GLEEM",branchName:"Gleem",timezone:"Africa/Cairo"};
const camp={branchCode:"CAMP_CAESAR",branchName:"Camp Caesar",timezone:"Africa/Cairo"};
const slot=(time:string,dayOffset:number=0,extra:Record<string,unknown>={})=>({time,dayOffset,available:true,...extra});

describe("nearest slot across explicitly selected public branches",()=>{
 it("compares authoritative branch-scoped server responses by actual calendar time and retains equal-time branch options",()=>{
  const result=summarizeNearestBranchSlots([gleem,camp],[
    {...gleem,status:"ok",days:[{businessDate:"2026-12-27",slots:[slot("01:00",1),slot("23:45")]}]},
    {...camp,status:"ok",days:[{businessDate:"2026-12-27",slots:[slot("23:45")]},{businessDate:"2026-12-28",slots:[slot("00:30")]}]},
  ]);
  expect(result.partial).toBe(false);
  expect(result.slots.map(s=>[s.branchCode,s.businessDate,s.time,s.dayOffset])).toEqual([
   ["CAMP_CAESAR","2026-12-27","23:45",0],["GLEEM","2026-12-27","23:45",0],
   ["CAMP_CAESAR","2026-12-28","00:30",0],["GLEEM","2026-12-27","01:00",1],
  ]);
 });
 it("does not invent availability on failed, missing, foreign, invalid or mismatched slot evidence",()=>{
  const result=summarizeNearestBranchSlots([gleem,camp],[
    {...gleem,status:"ok",days:[{businessDate:"2026-12-27",slots:[
      slot("11:00",0,{branchCode:"CAMP_CAESAR"}),slot("25:00"),slot("10:00",2),
      slot("12:00",0,{available:false}),slot("13:00",0,{businessDate:"2026-12-28"}),slot("14:00"),
    ]}]},
    {...camp,status:"failed"},
    {branchCode:"OTHER",branchName:"Other",timezone:"Africa/Cairo",status:"ok",days:[{businessDate:"2026-12-27",slots:[slot("09:00")]}]},
  ]);
  expect(result.partial).toBe(true);
  expect(result.failedBranchCodes).toContain("CAMP_CAESAR");
  expect(result.slots.map(s=>[s.branchCode,s.time])).toEqual([["GLEEM","14:00"]]);
 });
 it("treats a branch explicitly unavailable for the chosen services as not a failure; does not compare unsupported timezones",()=>{
  const result=summarizeNearestBranchSlots([gleem,camp],[{...gleem,status:"not_eligible"},{...camp,status:"ok",days:[]}]);
  expect(result.partial).toBe(false);expect(result.slots).toEqual([]);
  const bad=summarizeNearestBranchSlots([gleem,{...camp,timezone:"Europe/London"}],[
    {...gleem,status:"ok",days:[]},{...camp,timezone:"Europe/London",status:"ok",days:[{businessDate:"2026-12-27",slots:[slot("10:00")]}]},
  ]);
  expect(bad.partial).toBe(true);expect(bad.slots).toEqual([]);
 });
});
