import {describe,expect,it} from "vitest";
import {normalizeCreateResponse} from "../booking-api/booking";
import {resolveConfirmedBookingBarberName} from "../barberDisplayName";
import {bookingQuoteChanged,confirmedBookingTotal,confirmedBookingDuration,quotedServiceLine} from "../booking/booking-quote";
import type {BookingPlan} from "../booking-api/types";
describe("confirmed barber names are bound to the server assigned barber",()=>{
 it("retains both authoritative nested names when nearest assigns a different barber",()=>{
  const raw={ok:true,booking:{code:"fixture",empId:902,barber:{empId:902,nameAr:"حلاق آخر",nameEn:"Different Barber"},date:"2026-12-29",time:"12:00",services:[]}};
  const actual=normalizeCreateResponse(raw as Parameters<typeof normalizeCreateResponse>[0]);
  expect(actual).toMatchObject({empId:902,barberNameAr:"حلاق آخر",barberNameEn:"Different Barber"});
 });
 it("preserves an explicitly provided English spelling and never copies a selected name",()=>{
  const raw={ok:true,booking:{code:"fixture",barber:{empId:777,nameAr:"محمد شعبان",nameEn:"M.shaban"},services:[]}};
  const actual=normalizeCreateResponse(raw as Parameters<typeof normalizeCreateResponse>[0]);
  expect(actual).toMatchObject({empId:777,barberNameEn:"M.shaban"});
 });
});

describe("confirmation renders authoritative assigned barber even if absent from catalog",()=>{
 it("does not replace server assigned barber with old roster text or selected different employee",()=>{
  const b={empId:902,barberName:"حلاق آخر",barberNameAr:"حلاق آخر",barberNameEn:"Real Barber"};
  expect(resolveConfirmedBookingBarberName(b,{id:901,nameEn:"Wrong"},901,"Wrong","en")).toBe("Real Barber");
  expect(resolveConfirmedBookingBarberName(b,null,901,"Wrong","ar")).toBe("حلاق آخر");
  expect(resolveConfirmedBookingBarberName({empId:902},null,901,"Wrong","en")).toBeNull();
 });
 it("prefers the configured same-ID roster spelling over a legacy create-response map",()=>{
  expect(resolveConfirmedBookingBarberName({empId:902,barberNameAr:"كريم",barberNameEn:"Karim"},{id:902,nameAr:"كريم",nameEn:"Kareem"},901,"Wrong","en")).toBe("Kareem");
  expect(resolveConfirmedBookingBarberName({empId:902,barberNameEn:"Karim"},{id:903,nameEn:"Wrong"},901,"Wrong","en")).toBe("Karim");
 });
 it("falls back to same-ID roster primary language for older server response",()=>{
  expect(resolveConfirmedBookingBarberName({empId:902,barberName:"حلاق آخر"},{id:902,nameEn:"Real Barber"},901,"Wrong","en")).toBe("Real Barber");
 });
});
describe("booking quote guards",()=>{
 const plan={plan:[{serviceId:3,price:125,durationMinutes:35}],totalPrice:125,totalDurationMinutes:35} as BookingPlan;
 it("detects changed price/duration and reads authoritative line, not catalog",()=>{
  expect(bookingQuoteChanged(plan,100,30,[{id:3,price:100,durationMinutes:30}],false)).toBe(true);
  expect(quotedServiceLine(plan,3)).toMatchObject({price:125,durationMinutes:35});
  expect(quotedServiceLine(plan,4)).toBeNull();
  expect(quotedServiceLine({...plan,plan:[...plan.plan,...plan.plan]},3)).toBeNull();
 });
 it("prefers committed totals including zero rather than stale displayed catalog",()=>{
  expect(confirmedBookingTotal(120,125)).toBe(120);expect(confirmedBookingTotal(0,125)).toBe(0);
  expect(confirmedBookingTotal(undefined,125)).toBe(125);expect(confirmedBookingTotal(undefined,NaN)).toBeNull();
  expect(confirmedBookingDuration(40,35)).toBe(40);expect(confirmedBookingDuration(undefined,35)).toBe(35);
 });
});
