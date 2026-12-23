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

describe("CUT CLUB reward purchase",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  const live=(balance:number,item:Record<string,unknown>={})=>({ok:true,status:200,
    json:async()=>({ok:true,balance,purchaseEnabled:true,items:[{...reward,purchaseAvailable:true,...item}]})});
  it("asks to confirm, sends one keyed request and shows the voucher result",async()=>{
    const fetchMock=vi.fn()
      .mockResolvedValueOnce(live(250))
      .mockResolvedValueOnce({ok:true,status:200,json:async()=>({ok:true,replayed:false,itemId:15,coinsCharged:30,balanceAfter:220,voucherCode:"CUT-"+"A".repeat(40)})})
      .mockResolvedValueOnce(live(220));
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"اشتري بـ ٣٠ CC"}));
    expect(screen.getByText(/ورصيدك هيبقى ٢٢٠ CC/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"تأكيد الشراء"}));
    expect(await screen.findByText(/اشتريت ماسك وجه بـ ٣٠ CC/)).toBeInTheDocument();
    const [url,init]=fetchMock.mock.calls[1];
    expect(url).toBe("/api/club/rewards/purchase");
    const sent=JSON.parse(init.body);
    expect(Object.keys(sent).sort()).toEqual(["expectedCoins","idempotencyKey","itemId"]);
    expect(sent).toMatchObject({itemId:15,expectedCoins:30});
    expect(sent.idempotencyKey).toMatch(/^[A-Za-z0-9_-]{20,64}$/);
  });
  it("retries a failed attempt with the same key so coins are never spent twice",async()=>{
    const fetchMock=vi.fn()
      .mockResolvedValueOnce(live(250))
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ok:true,status:200,json:async()=>({ok:true,replayed:true,itemId:15,coinsCharged:30,balanceAfter:220,voucherCode:"CUT-"+"B".repeat(40)})})
      .mockResolvedValueOnce(live(220));
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"اشتري بـ ٣٠ CC"}));
    fireEvent.click(screen.getByRole("button",{name:"تأكيد الشراء"}));
    expect(await screen.findByText(/الاتصال اتقطع/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"تأكيد الشراء"}));
    expect(await screen.findByText(/اشتريت ماسك وجه/)).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).idempotencyKey).toBe(JSON.parse(fetchMock.mock.calls[2][1].body).idempotencyKey);
  });
  it("explains a refused purchase and that nothing was charged",async()=>{
    const fetchMock=vi.fn()
      .mockResolvedValueOnce(live(250))
      .mockResolvedValueOnce({ok:false,status:409,json:async()=>({ok:false,code:"REWARD_PURCHASE_UNAVAILABLE"})})
      .mockResolvedValueOnce(live(250,{stockState:"out_of_stock",purchaseAvailable:false}));
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"اشتري بـ ٣٠ CC"}));
    fireEvent.click(screen.getByRole("button",{name:"تأكيد الشراء"}));
    expect(await screen.findByText(/مفيش أي Coins اتخصمت/)).toBeInTheDocument();
    expect(await screen.findByRole("button",{name:"شراء ماسك وجه: خلصت حاليًا"})).toBeDisabled();
  });
  it("shows why an item cannot be bought",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(live(10,{purchaseAvailable:false,canAfford:false})));
    render(<RewardsMarketplace/>);
    expect(await screen.findByRole("button",{name:"شراء ماسك وجه: رصيدك أقل من سعر المكافأة"})).toBeDisabled();
  });
});
