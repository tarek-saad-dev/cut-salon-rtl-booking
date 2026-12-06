import {fireEvent,render,screen,waitFor} from "@testing-library/react";
import {afterEach,describe,expect,it,vi} from "vitest";
import RewardPurchaseHistory from "./RewardPurchaseHistory";
const items=[{id:15,nameAr:"ماسك وجه"}];
const entry={itemId:15,inventoryId:4,coinsCharged:30,balanceAfter:100,createdAtUtc:'2026-12-06T12:00:00.000Z'};
const response=(receipts:unknown[])=>({ok:true,status:200,json:async()=>({ok:true,receipts})});
describe("committed purchase history",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it("does not fetch until requested and shows a read-only receipt",async()=>{
    const fetcher=vi.fn().mockResolvedValue(response([entry]));
    vi.stubGlobal("fetch",fetcher);
    render(<RewardPurchaseHistory items={items}/>);
    expect(fetcher).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button",{name:"عرض العمليات المؤكدة"}));
    expect(await screen.findByText("ماسك وجه")).toBeInTheDocument();
    expect(fetcher.mock.calls[0][0]).toBe("/api/club/rewards/purchases");
    expect(fetcher.mock.calls[0][1].method).toBeUndefined();
    expect(screen.getByText(/عدم ظهور عملية لا يعني/)).toBeInTheDocument();
  });
  it("clears old receipt on unauthorized refresh and offers sign-in",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(response([entry])).mockResolvedValueOnce({ok:false,status:401}));
    render(<RewardPurchaseHistory items={items}/>);
    fireEvent.click(screen.getByRole("button",{name:"عرض العمليات المؤكدة"}));
    expect(await screen.findByText("ماسك وجه")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"تحديث العمليات المؤكدة"}));
    expect(await screen.findByRole("link",{name:"سجّل دخولك مجددًا"})).toBeInTheDocument();
    await waitFor(()=>expect(screen.queryByText("ماسك وجه")).not.toBeInTheDocument());
  });
  it("empty history does not claim a purchase failed",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(response([])));
    render(<RewardPurchaseHistory items={items}/>);
    fireEvent.click(screen.getByRole("button",{name:"عرض العمليات المؤكدة"}));
    expect(await screen.findByText("مفيش عمليات مؤكدة ظاهرة حاليًا.")).toBeInTheDocument();
    expect(screen.getByText(/عدم ظهور عملية لا يعني/)).toBeInTheDocument();
  });
});
