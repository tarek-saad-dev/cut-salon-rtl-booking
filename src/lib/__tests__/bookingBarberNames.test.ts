import { describe, expect, it } from "vitest";
import { resolveBookingBarberName } from "../barberDisplayName";
describe("booking barber name localization",()=>{
 it("uses the exact configured English spelling, keeping punctuation",()=>{
  const b={nameAr:"محمد.شعبان",nameEn:"M.shaban",name:"محمد.شعبان"};
  expect(resolveBookingBarberName(b,"en")).toBe("M.shaban");
  expect(resolveBookingBarberName(b,"ar")).toBe("محمد شعبان");
 });
 it("falls back only to available values without guessing",()=>{
  expect(resolveBookingBarberName({nameAr:"عمر",nameEn:" "},"en")).toBe("عمر");
  expect(resolveBookingBarberName({nameAr:null,nameEn:"Omar"},"ar")).toBe("Omar");
  expect(resolveBookingBarberName({name:"Legacy"},"en")).toBe("Legacy");
  expect(resolveBookingBarberName({},"en")).toBe("");
 });
});