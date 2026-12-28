import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, cleanup, fireEvent, within } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";
import BookingServiceSelect from "@/components/BookingServiceSelect";
import type { BookingService } from "@/lib/booking-api";

const service=(id:number,name:string,overrides:Partial<BookingService>={}):BookingService=>({
  id,name,nameAr:name,nameEn:name,price:120,durationMinutes:20,categoryName:"Services",isBookableOnline:true,...overrides
});
const haircut=service(1,"Hair Cut",{price:200,durationMinutes:30});
const advanced=service(2,"Advanced Cut",{price:280,durationMinutes:45});
const combo=service(3,"Haircut & Beard",{price:320,durationMinutes:50});
const mask=service(4,"Face Mask",{price:60,durationMinutes:10});
const towel=service(5,"Hot / Cold Towel",{price:40,durationMinutes:5});

describe("optional visit recommendations",()=>{
 beforeEach(()=>localStorage.setItem("cut-salon-lang","en"));
 afterEach(()=>{cleanup();localStorage.clear();});
 it("uses explicit replacement and add-on actions, never adds anything automatically or claims popularity",()=>{
  const core=vi.fn(),toggle=vi.fn();
  const props={services:[haircut,advanced,combo,mask,towel],selectedIds:[1],onCoreSelect:core,onToggleService:toggle};
  const {container,rerender}=render(<LanguageProvider><BookingServiceSelect {...props}/></LanguageProvider>);
  const section=container.querySelector("[data-visit-recommendations]") as HTMLElement;
  expect(section).toBeTruthy();
  expect(section.textContent).not.toContain("Commonly added");
  expect(core).not.toHaveBeenCalled();expect(toggle).not.toHaveBeenCalled();
  const upgrade=within(section).getByRole("button",{name:/Replace.*Advanced Cut/i});
  expect(upgrade.textContent).toContain("280");
  fireEvent.click(upgrade);expect(core).toHaveBeenCalledExactlyOnceWith(2);expect(toggle).not.toHaveBeenCalled();
  fireEvent.click(within(section).getByRole("checkbox",{name:/Face Mask/i}));expect(toggle).toHaveBeenCalledExactlyOnceWith(4);
  rerender(<LanguageProvider><BookingServiceSelect {...props} selectedIds={[2,4]}/></LanguageProvider>);
  expect(container.querySelector("[data-visit-recommendations]")?.textContent).not.toContain("Face Mask");
  expect(container.querySelector("[data-visit-recommendations]")?.textContent).not.toContain("Replace with Advanced Cut");
 });
 it("never recommends hidden, non-bookable, ambiguous, already selected or unrelated services",()=>{
  const unknown=service(9,"An unknown service");
  const unbookable=service(10,"Hair Styling",{isBookableOnline:false});
  const hidden=service(11,"Face Mask",{groomContextOnly:true});
  const long=service(12,"Hair Oil Treatment",{durationMinutes:90});
  const core=vi.fn(),toggle=vi.fn();
  const {container}=render(<LanguageProvider><BookingServiceSelect services={[haircut,unknown,unbookable,hidden,long,towel]} selectedIds={[1,5]} onCoreSelect={core} onToggleService={toggle}/></LanguageProvider>);
  expect(container.querySelector("[data-visit-recommendations]")).toBeNull();
  expect(core).not.toHaveBeenCalled();expect(toggle).not.toHaveBeenCalled();
 });
 it("respects branch eligibility without hiding the main catalogue",()=>{
  const {container}=render(<LanguageProvider><BookingServiceSelect services={[haircut,advanced,mask]} selectedIds={[1]} onCoreSelect={()=>{}} onToggleService={()=>{}} recommendationAllowed={()=>false}/></LanguageProvider>);
  expect(container.querySelector("[data-visit-recommendations]")).toBeNull();
  expect(container.querySelector("[data-all-services]")).toBeTruthy();
 });
 it("offers an actual combo only through explicit replacement, not by appending a competing service",()=>{
  const core=vi.fn(),toggle=vi.fn();
  const {container}=render(<LanguageProvider><BookingServiceSelect services={[haircut,combo]} selectedIds={[1]} onCoreSelect={core} onToggleService={toggle}/></LanguageProvider>);
  const section=container.querySelector("[data-visit-recommendations]") as HTMLElement;
  fireEvent.click(within(section).getByRole("button",{name:/Replace.*Haircut & Beard/i}));
  expect(core).toHaveBeenCalledExactlyOnceWith(3);expect(toggle).not.toHaveBeenCalled();
 });
});