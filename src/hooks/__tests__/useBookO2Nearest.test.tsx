import { act, renderHook, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBookO2Session } from "../useBookO2Session";
const route=vi.hoisted(()=>({params:new URLSearchParams(),replace:vi.fn(),push:vi.fn()}));
const mocked=vi.hoisted(()=>({createBookingPlan:vi.fn(),loadV2Matrix:vi.fn(()=>new Promise(()=>{}))}));
vi.mock("next/navigation",()=>({useRouter:()=>route,useSearchParams:()=>route.params}));
const services=[{id:1,name:"Hair Cut",nameAr:"قص الشعر",nameEn:"Hair Cut",price:999,durationMinutes:60,categoryName:"Hair",isBookableOnline:true}];
const boot={ok:true,salon:{name:"CUT",timezone:"Africa/Cairo",currency:"EGP",bookingEnabled:true,logoUrl:null},settings:{allowSpecificBarber:true,allowNearestBarber:true,defaultMode:"nearest",slotIntervalMinutes:15,maxBookingDaysAhead:14,minNoticeMinutes:0},branches:[{branchCode:"GLEEM",branchName:"Gleem",timeZone:"Africa/Cairo"},{branchCode:"CAMP_CAESAR",branchName:"Camp Caesar",timeZone:"Africa/Cairo"}],services,barbers:[],fetchedAt:0};
vi.mock("@/hooks/bookingFlowV2Support",async importOriginal=>({...await importOriginal<object>(),ensureBookingV2Bootstrap:async()=>boot,loadV2Matrix:mocked.loadV2Matrix}));
vi.mock("@/lib/booking-api",async importOriginal=>({...await importOriginal<object>(),createBookingPlan:mocked.createBookingPlan}));
const actual={...services[0],price:200,durationMinutes:30};
const catalog={services:[actual],categories:[],mostPopular:null};
const slot={branchCode:"CAMP_CAESAR",branchName:"Camp Caesar",businessDate:"2026-12-27",date:"2026-12-27",time:"01:00",dayOffset:1 as const,available:true};
beforeEach(()=>{
 route.params=new URLSearchParams("mode=nearest");route.replace.mockClear();route.push.mockClear();mocked.createBookingPlan.mockReset();mocked.loadV2Matrix.mockClear();
 sessionStorage.clear();
});
afterEach(cleanup);
describe("nearest branch handoff in canonical booking session",()=>{
 it("opens cross-branch finder for nearest intent without guessing a branch, retains branch-specific price and exact overnight plan",async()=>{
  const {result}=renderHook(()=>useBookO2Session());
  await waitFor(()=>expect(result.current.bootstrapStatus).toBe("ready"));
  expect(result.current.nearestSearch).toBe(true);
  expect(result.current.effectiveBranchCode).toBeNull();
  expect(mocked.loadV2Matrix).not.toHaveBeenCalled();
  act(()=>result.current.selectNearestResult({serviceIds:[1],slot,catalog}));
  expect(result.current.step).toBe("details");expect(result.current.branchCode).toBe("CAMP_CAESAR");
  expect(result.current.selectedServices[0]).toMatchObject({price:200,durationMinutes:30});
  expect(result.current.selectedSlot).toMatchObject({branchCode:"CAMP_CAESAR",businessDate:"2026-12-27",dayOffset:1});
  act(()=>{result.current.setCustomerName("Fixture Customer");result.current.setCustomerPhone("01000000000");});
  mocked.createBookingPlan.mockResolvedValue({data:{planToken:"fixture"}});
  await act(async()=>{await result.current.requestPlan();});
  expect(mocked.createBookingPlan).toHaveBeenCalledWith(expect.objectContaining({branchCode:"CAMP_CAESAR",serviceIds:[1],date:"2026-12-27",time:"01:00",dayOffset:1,mode:"nearest"}));
  expect(result.current.step).toBe("review");
 });
 it("reopens cross-branch picker from details without retaining stale branch or slot",async()=>{
  const {result}=renderHook(()=>useBookO2Session());await waitFor(()=>expect(result.current.bootstrapStatus).toBe("ready"));
  act(()=>result.current.selectNearestResult({serviceIds:[1],slot,catalog}));
  act(()=>result.current.goBack());
  expect(result.current.nearestSearch).toBe(true);expect(result.current.step).toBe("branch");
  expect(result.current.branchCode).toBeNull();expect(result.current.selectedSlot).toBeUndefined();
  expect(result.current.serviceIds).toEqual([1]);
  act(()=>result.current.chooseBranchInstead());
  expect(result.current.nearestSearch).toBe(false);expect(result.current.step).toBe("branch");
 });
 it("preserves explicit branch, package and barber intents",async()=>{
  route.params=new URLSearchParams("mode=nearest&branch=GLEEM");
  const first=renderHook(()=>useBookO2Session());expect(first.result.current.nearestSearch).toBe(false);expect(first.result.current.step).toBe("services");first.unmount();
  route.params=new URLSearchParams("mode=nearest&packageId=2");
  const second=renderHook(()=>useBookO2Session());expect(second.result.current.nearestSearch).toBe(false);expect(second.result.current.step).toBe("branch");second.unmount();
  route.params=new URLSearchParams("mode=branch");
  const third=renderHook(()=>useBookO2Session());expect(third.result.current.nearestSearch).toBe(false);expect(third.result.current.step).toBe("branch");
 });
});