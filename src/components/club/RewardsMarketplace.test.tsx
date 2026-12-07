import {act,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {afterEach,describe,expect,it,vi} from "vitest";
import RewardsMarketplace from "./RewardsMarketplace";

const reward={id:15,nameAr:"ماسك وجه",nameEn:"Face Mask",description:"خدمة",priceCoins:30,
  serviceId:39,stockState:"available",expiresAfterDays:30,canAfford:true,serviceMappingReady:true,purchaseAvailable:false};
const response=(balance:number)=>({ok:true,status:200,json:async()=>({ok:true,balance,purchaseEnabled:false,items:[reward]})});

describe("CUT CLUB read-only reward storefront",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it("shows the real catalog but never enables checkout",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(response(250)));
    render(<RewardsMarketplace/>);
    expect(await screen.findByRole("heading",{name:"ماسك وجه"})).toBeInTheDocument();
    expect(screen.getByRole("button",{name:"شراء ماسك وجه غير متاح حاليًا"})).toBeDisabled();
    expect(screen.getByText("٢٥٠ CC")).toBeInTheDocument();
  });
  it("ignores an older response when a newer refresh has completed",async()=>{
    let finishOld!:(value:unknown)=>void;
    const old=new Promise(resolve=>{finishOld=resolve;});
    const fetchMock=vi.fn().mockReturnValueOnce(old).mockResolvedValueOnce(response(50));
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    await waitFor(()=>expect(fetchMock).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button",{name:"تحديث"}));
    expect(await screen.findByText("٥٠ CC")).toBeInTheDocument();
    await act(async()=>{finishOld(response(250));await old;});
    expect(screen.queryByText("٢٥٠ CC")).not.toBeInTheDocument();
    expect(screen.getByText("٥٠ CC")).toBeInTheDocument();
  });
  it("clears previously displayed wallet data if the next request loses authorization",async()=>{
    const fetchMock=vi.fn().mockResolvedValueOnce(response(250)).mockResolvedValueOnce({ok:false,status:401});
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    expect(await screen.findByText("٢٥٠ CC")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"تحديث"}));
    expect(await screen.findByRole("link",{name:"تسجيل الدخول"})).toBeInTheDocument();
    expect(screen.queryByText("٢٥٠ CC")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading",{name:"ماسك وجه"})).not.toBeInTheDocument();
  });
});

describe("CUT CLUB checkout UI — synthetic future server readiness only",()=>{
  const ready=()=>({ok:true,status:200,json:async()=>({ok:true,balance:250,purchaseEnabled:true,items:[{...reward,purchaseAvailable:true}]})});
  const code="CUT-"+"B".repeat(40);
  const receipt={ok:true,replayed:true,receipt:{itemId:15,inventoryId:8,coinsCharged:30,balanceAfter:220,voucherCode:code}};
  const recovered={ok:true,status:"COMMITTED",receipt:{itemId:15,inventoryId:8,coinsCharged:30,balanceAfter:220,createdAtUtc:"2026-12-07T00:00:00.000Z"}};
  const voucher={ok:true,voucher:{inventoryId:8,voucherCode:code}};
  const key="12345678-1234-4123-8123-123456789abc";
  const saved={status:"PENDING",requestKey:key,itemId:15,expectedCoins:30,consentExpiresAtUtc:"2030-01-01T00:00:00.000Z"};
  const json=(body:unknown)=>({ok:true,status:200,json:async()=>body});
  const intent=(value:unknown)=>json({ok:true,intent:value});
  const none=()=>intent({status:"NONE"});
  const calls=(mock:ReturnType<typeof vi.fn>,path:string)=>mock.mock.calls.filter(c=>c[0]===path);
  afterEach(()=>vi.unstubAllGlobals());
  it("reads current owner intent before enabling checkout; initial cancellation sends no mutation",async()=>{
    const mock=vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(none());
    vi.stubGlobal("fetch",mock);
    render(<RewardsMarketplace/>);
    const buy=await screen.findByRole("button",{name:"شراء ماسك وجه"});
    await waitFor(()=>expect(buy).toBeEnabled());
    fireEvent.click(buy);
    expect(screen.getByText("هيتم خصم ٣٠ CC من رصيدك.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"إلغاء"}));
    expect(mock).toHaveBeenCalledTimes(2);
    expect(mock.mock.calls.every(c=>c[1]?.method===undefined)).toBe(true);
  });
  it("prepares server key then requires explicit spend; lost response recovers without new debit",async()=>{
    const mock=vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(none())
      .mockResolvedValueOnce(intent(saved)).mockRejectedValueOnce(Error("network"))
      .mockResolvedValueOnce(ready()).mockResolvedValueOnce(intent({...saved,status:"COMMITTED"}))
      .mockResolvedValueOnce(json(recovered)).mockResolvedValueOnce(json(voucher));
    vi.stubGlobal("fetch",mock);
    render(<RewardsMarketplace/>);
    const buy=await screen.findByRole("button",{name:"شراء ماسك وجه"});
    await waitFor(()=>expect(buy).toBeEnabled());fireEvent.click(buy);
    fireEvent.click(screen.getByRole("button",{name:"حفظ طلب الشراء"}));
    const spend=await screen.findByRole("button",{name:"تنفيذ الشراء"});
    expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(0);
    expect(JSON.parse(mock.mock.calls[2][1].body)).toEqual({action:"prepare",itemId:15,expectedCoins:30});
    fireEvent.click(spend);
    fireEvent.click(await screen.findByRole("button",{name:"إعادة التحقق من الطلب"}));
    const recover=await screen.findByRole("button",{name:"استرجاع إيصال الشراء"});
    expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(1);
    fireEvent.click(recover);
    expect(await screen.findByText("تم شراء المكافأة")).toBeInTheDocument();
    const posts=calls(mock,"/api/club/rewards/purchase");
    expect(posts).toHaveLength(1);
    const reads=calls(mock,"/api/club/rewards/purchases");
    expect(reads).toHaveLength(1);
    expect(reads[0][1].method).toBeUndefined();
    expect(reads[0][1].headers).toEqual({"X-Cut-Club-Request-Key":key});
    expect(JSON.parse(posts[0][1].body)).toEqual({itemId:15,expectedCoins:30,idempotencyKey:key});
    expect(screen.queryByText(code)).not.toBeInTheDocument();
    expect(screen.getByRole("button",{name:"استلمت الكود — إغلاق الطلب"})).toBeDisabled();
    fireEvent.click(await screen.findByRole("button",{name:"إظهار كود القسيمة"}));
    expect(await screen.findByText(code)).toBeInTheDocument();
    expect(screen.getByRole("button",{name:"استلمت الكود — إغلاق الطلب"})).toBeEnabled();
  });
  it("recovers pending on remount with no automatic purchase; cancels exact saved key",async()=>{
    const mock=vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(intent(saved))
      .mockResolvedValueOnce(intent({status:"CANCELLED"})).mockResolvedValueOnce(ready()).mockResolvedValueOnce(none());
    vi.stubGlobal("fetch",mock);
    render(<RewardsMarketplace/>);
    await screen.findByRole("button",{name:"تنفيذ الشراء"});
    expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button",{name:"إلغاء الطلب المحفوظ"}));
    await waitFor(()=>expect(screen.getByRole("button",{name:"شراء ماسك وجه"})).toBeEnabled());
    expect(JSON.parse(mock.mock.calls[2][1].body)).toEqual({action:"cancel",requestKey:key});
    expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(0);
  });
  it("expired intent is never spendable; failed recovery blocks all new purchases",async()=>{
    const mock=vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(intent({...saved,status:"EXPIRED_UNCONFIRMED"}))
      .mockRejectedValueOnce(Error("network"));
    vi.stubGlobal("fetch",mock);
    render(<RewardsMarketplace/>);
    await screen.findByText(/انتهت صلاحية تأكيد السعر/);
    expect(screen.queryByRole("button",{name:"تنفيذ الشراء"})).not.toBeInTheDocument();
    expect(screen.getByRole("button",{name:"شراء ماسك وجه"})).toBeDisabled();
    fireEvent.click(screen.getByRole("button",{name:"إلغاء الطلب المحفوظ"}));
    await screen.findByRole("button",{name:"إعادة التحقق من الطلب"});
    expect(screen.getByRole("button",{name:"شراء ماسك وجه"})).toBeDisabled();
    expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(0);
  });
  it("acknowledges confirmed receipt only after explicit reveal; refreshes catalog",async()=>{
    const mock=vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(intent({...saved,status:"COMMITTED"}))
      .mockResolvedValueOnce(json(recovered)).mockResolvedValueOnce(json(voucher)).mockResolvedValueOnce(intent({status:"ACKNOWLEDGED"}))
      .mockResolvedValueOnce(ready()).mockResolvedValueOnce(none());
    vi.stubGlobal("fetch",mock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"استرجاع إيصال الشراء"}));
    fireEvent.click(await screen.findByRole("button",{name:"إظهار كود القسيمة"}));
    await screen.findByText(code);
    fireEvent.click(screen.getByRole("button",{name:"استلمت الكود — إغلاق الطلب"}));
    await waitFor(()=>expect(screen.getByRole("button",{name:"شراء ماسك وجه"})).toBeEnabled());
    expect(JSON.parse(mock.mock.calls[4][1].body)).toEqual({action:"acknowledge",requestKey:key});
    expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(0);
    expect(screen.queryByText(code)).not.toBeInTheDocument();
  });
  it("account remount discards a late purchase response from the previous account",async()=>{
    let finish!:(value:unknown)=>void;
    const late=new Promise(resolve=>{finish=resolve;});
    const mock=vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(intent(saved))
      .mockReturnValueOnce(late).mockResolvedValueOnce(ready()).mockResolvedValueOnce(none());
    vi.stubGlobal("fetch",mock);
    const view=render(<RewardsMarketplace key="original-account"/>);
    fireEvent.click(await screen.findByRole("button",{name:"تنفيذ الشراء"}));
    await waitFor(()=>expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(1));
    const oldSignal=mock.mock.calls[2][1].signal as AbortSignal;
    view.rerender(<RewardsMarketplace key="replacement-account"/>);
    await waitFor(()=>expect(screen.getByRole("button",{name:"شراء ماسك وجه"})).toBeEnabled());
    expect(oldSignal.aborted).toBe(true);
    await act(async()=>{finish(json(receipt));await late;});
    expect(screen.queryByText(code)).not.toBeInTheDocument();
    expect(screen.queryByText("تم شراء المكافأة")).not.toBeInTheDocument();
    expect(screen.queryByRole("button",{name:"تنفيذ الشراء"})).not.toBeInTheDocument();
    expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(1);
  });
  it("bfcache restoration clears revealed voucher and revalidates current session",async()=>{
    const mock=vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(intent({...saved,status:"COMMITTED"}))
      .mockResolvedValueOnce(json(recovered)).mockResolvedValueOnce(json(voucher)).mockResolvedValueOnce({ok:false,status:401});
    vi.stubGlobal("fetch",mock);render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"استرجاع إيصال الشراء"}));
    fireEvent.click(await screen.findByRole("button",{name:"إظهار كود القسيمة"}));
    expect(await screen.findByText(code)).toBeInTheDocument();
    const restore=new Event("pageshow");Object.defineProperty(restore,"persisted",{value:true});
    await act(async()=>window.dispatchEvent(restore));
    expect(screen.queryByText(code)).not.toBeInTheDocument();
    expect(await screen.findByRole("link",{name:"تسجيل الدخول"})).toBeInTheDocument();
    expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(0);
  });
  it("a used or expired voucher does not force another purchase to close a confirmed intent",async()=>{
    const mock=vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(intent({...saved,status:"COMMITTED"}))
      .mockResolvedValueOnce(json(recovered)).mockResolvedValueOnce({ok:false,status:404})
      .mockResolvedValueOnce(intent({status:"ACKNOWLEDGED"})).mockResolvedValueOnce(ready()).mockResolvedValueOnce(none());
    vi.stubGlobal("fetch",mock);render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"استرجاع إيصال الشراء"}));
    fireEvent.click(await screen.findByRole("button",{name:"إظهار كود القسيمة"}));
    fireEvent.click(await screen.findByRole("button",{name:"إغلاق الطلب المؤكد"}));
    await waitFor(()=>expect(screen.getByRole("button",{name:"شراء ماسك وجه"})).toBeEnabled());
    expect(calls(mock,"/api/club/rewards/purchase")).toHaveLength(0);
    expect(screen.queryByText(code)).not.toBeInTheDocument();
  });
  it("rejects mismatched receipt and clears data on lost authorization",async()=>{
    const mock=vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce(intent(saved))
      .mockResolvedValueOnce(json({...receipt,receipt:{...receipt.receipt,coinsCharged:31}}))
      .mockResolvedValueOnce({ok:false,status:401});
    vi.stubGlobal("fetch",mock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"تنفيذ الشراء"}));
    fireEvent.click(await screen.findByRole("button",{name:"إعادة التحقق من الطلب"}));
    expect(await screen.findByRole("link",{name:"تسجيل الدخول"})).toBeInTheDocument();
    expect(screen.queryByText("تم شراء المكافأة")).not.toBeInTheDocument();
    expect(screen.queryByText(code)).not.toBeInTheDocument();
    expect(screen.queryByText("٢٥٠ CC")).not.toBeInTheDocument();
  });
});
