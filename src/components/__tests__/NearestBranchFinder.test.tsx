import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";
import NearestBranchFinder from "@/components/book/NearestBranchFinder";
const helpers=vi.hoisted(()=>({loadNearestCatalogs:vi.fn(),buildNearestServiceCatalog:vi.fn(),searchNearestBranchSlots:vi.fn()}));
vi.mock("@/lib/booking/nearest-branch-search",()=>helpers);
vi.mock("@/components/BookingServiceSelect",()=>({default:(props:{selectedIds:number[];onToggleService:(n:number)=>void;onContinue:()=>void})=><>
 <button onClick={()=>props.onToggleService(1)}>Choose service</button>
 <button disabled={!props.selectedIds.length} onClick={props.onContinue}>Find times</button>
</>}));
const gleem={branchCode:"GLEEM",branchName:"Gleem",timezone:"Africa/Cairo"};
const camp={branchCode:"CAMP_CAESAR",branchName:"Camp Caesar",timezone:"Africa/Cairo"};
const branches=[gleem,camp];
const service={id:1,name:"Hair Cut",nameAr:"قص الشعر",nameEn:"Hair Cut",price:200,durationMinutes:30,categoryName:"Hair",isBookableOnline:true};
const catalog={services:[service],categories:[],mostPopular:null};
const contexts=[{...gleem,status:"ok",catalog},{...camp,status:"ok",catalog}];
const slot={...camp,businessDate:"2026-12-27",date:"2026-12-27",time:"01:00",available:true,dayOffset:1};
beforeEach(()=>{
 localStorage.setItem("cut-salon-lang","en");vi.resetAllMocks();
 helpers.loadNearestCatalogs.mockResolvedValue(contexts);
 helpers.buildNearestServiceCatalog.mockReturnValue({catalog,serviceBranches:{1:["GLEEM","CAMP_CAESAR"]},conflictingServiceIds:[],partial:false});
});
afterEach(()=>{cleanup();localStorage.clear()});
describe("Nearest branch finder",()=>{
 it("uses an explicit service request then hands off exact chosen branch, business date and overnight offset",async()=>{
  helpers.searchNearestBranchSlots.mockResolvedValue({slots:[slot],partial:false,failedBranchCodes:[]});
  const onSelect=vi.fn(),onChooseBranch=vi.fn();
  render(<LanguageProvider><NearestBranchFinder branches={branches} initialServiceIds={[]} onSelect={onSelect} onChooseBranch={onChooseBranch}/></LanguageProvider>);
  fireEvent.click(await screen.findByText("Choose service"));
  fireEvent.click(screen.getByText("Find times"));
  const choice=await screen.findByRole("button",{name:/Camp Caesar/});
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.click(choice);
  expect(onSelect).toHaveBeenCalledWith({serviceIds:[1],slot:expect.objectContaining({branchCode:"CAMP_CAESAR",businessDate:"2026-12-27",dayOffset:1}),catalog});
 });
 it("shows partial results honestly and lets customer choose a branch without any time selection",async()=>{
  helpers.searchNearestBranchSlots.mockResolvedValue({slots:[slot],partial:true,failedBranchCodes:["GLEEM"]});
  const onSelect=vi.fn(),onChooseBranch=vi.fn();
  render(<LanguageProvider><NearestBranchFinder branches={branches} initialServiceIds={[1]} onSelect={onSelect} onChooseBranch={onChooseBranch}/></LanguageProvider>);
  fireEvent.click(await screen.findByText("Find times"));
  await screen.findByText(/Some branches could not be checked/);
  expect(screen.queryByText("Earliest available")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Choose a branch instead"}));
  expect(onChooseBranch).toHaveBeenCalledTimes(1);expect(onSelect).not.toHaveBeenCalled();
 });
 it("does not claim a confirmed slot when the server reports none",async()=>{
  helpers.searchNearestBranchSlots.mockResolvedValue({slots:[],partial:false,failedBranchCodes:[]});
  const onSelect=vi.fn();
  render(<LanguageProvider><NearestBranchFinder branches={branches} initialServiceIds={[1]} onSelect={onSelect} onChooseBranch={vi.fn()}/></LanguageProvider>);
  fireEvent.click(await screen.findByText("Find times"));
  await screen.findByText("No available times for these services.");
  expect(onSelect).not.toHaveBeenCalled();
 });
});