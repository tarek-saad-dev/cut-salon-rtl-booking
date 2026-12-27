import {describe,expect,it} from "vitest";
import {normalizeCreateResponse} from "../booking-api/booking";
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
