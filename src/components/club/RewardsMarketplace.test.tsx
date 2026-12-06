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
  const key="12345678-1234-4123-8123-123456789abc";
  afterEach(()=>vi.unstubAllGlobals());
  it("requires explicit consent; cancellation sends no mutation",async()=>{
    const fetchMock=vi.fn().mockResolvedValue(ready());
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"شراء ماسك وجه"}));
    expect(screen.getByText("هيتم خصم ٣٠ CC من رصيدك.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"إلغاء"}));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("retains exactly the same command on a lost response; no new purchase while uncertain; reveals receipt code only on click",async()=>{
    vi.stubGlobal("crypto",{randomUUID:vi.fn(()=>key)});
    const fetchMock=vi.fn().mockResolvedValueOnce(ready()).mockRejectedValueOnce(Error("network"))
      .mockResolvedValueOnce({ok:true,status:200,json:async()=>receipt});
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"شراء ماسك وجه"}));
    fireEvent.click(screen.getByRole("button",{name:"تأكيد الخصم"}));
    const retry=await screen.findByRole("button",{name:"إعادة التحقق من الطلب"});
    expect(screen.getByRole("button",{name:"شراء ماسك وجه"})).toBeDisabled();
    expect(screen.getByRole("button",{name:"تحديث",exact:true})).toBeDisabled();
    fireEvent.click(retry);
    expect(await screen.findByText("تم شراء المكافأة")).toBeInTheDocument();
    expect(fetchMock.mock.calls[1][1].body).toBe(fetchMock.mock.calls[2][1].body);
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({itemId:15,expectedCoins:30,idempotencyKey:key});
    expect(screen.queryByText(code)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"إظهار كود القسيمة"}));
    expect(screen.getByText(code)).toBeInTheDocument();
  });
  it("treats a mismatched success receipt as uncertain, not a completed purchase",async()=>{
    vi.stubGlobal("crypto",{randomUUID:vi.fn(()=>key)});
    vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(ready()).mockResolvedValueOnce({ok:true,status:200,json:async()=>({...receipt,receipt:{...receipt.receipt,coinsCharged:31}})}));
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"شراء ماسك وجه"}));
    fireEvent.click(screen.getByRole("button",{name:"تأكيد الخصم"}));
    expect(await screen.findByRole("button",{name:"إعادة التحقق من الطلب"})).toBeInTheDocument();
    expect(screen.queryByText("تم شراء المكافأة")).not.toBeInTheDocument();
  });
});
