import {fireEvent,render,screen} from "@testing-library/react";
import {afterEach,describe,expect,it,vi} from "vitest";
import RewardsMarketplace from "./RewardsMarketplace";
import {chanceLabel,prizeEffect} from "./rewardLabels";

const discount={id:21,nameAr:"خصم على الحلاقة",nameEn:"Haircut 50% off",description:"",priceCoins:90,serviceId:9,
  stockState:"available",expiresAfterDays:30,canAfford:true,serviceMappingReady:true,purchaseAvailable:true,
  kind:"DISCOUNT_PERCENT",discountPercent:50,priceGems:0,canAffordGems:true};
const box={id:50,nameAr:"صندوق المفاجأة",nameEn:"Mystery box",description:"",priceCoins:60,stockState:"available",
  expiresAfterDays:14,canAfford:true,purchaseAvailable:true,prizes:[
    {nameAr:"خصم 20% على الفيد",kind:"DISCOUNT_PERCENT",discountPercent:20,chancePercent:60},
    {nameAr:"خصم 50% على الفيد",kind:"DISCOUNT_PERCENT",discountPercent:50,chancePercent:39.5},
    {nameAr:"بروتين مجانًا",kind:"FREE_SERVICE",discountPercent:null,chancePercent:0.5},
  ]};
const catalog=(boxes:unknown[],balance=250)=>({ok:true,status:200,
  json:async()=>({ok:true,balance,gemBalance:3,purchaseEnabled:true,items:[discount],boxes})});

describe("CUT CLUB mystery box on the website",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it("labels prizes and chances in plain words",()=>{
    expect(prizeEffect({kind:"DISCOUNT_PERCENT",discountPercent:20})).toBe("خصم 20%");
    expect(prizeEffect({kind:"FREE_SERVICE",discountPercent:null})).toBe("مجانًا");
    expect(chanceLabel(60)).toBe("٦٠%");
    expect(chanceLabel(0.5)).toBe("أقل من 1%");
  });
  it("shows the box, its coins price and every prize with its chance before opening",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(catalog([box])));
    render(<RewardsMarketplace/>);
    expect(await screen.findByRole("heading",{name:"صندوق المفاجأة"})).toBeInTheDocument();
    expect(screen.getByTestId("mystery-box-price")).toHaveTextContent("٦٠");
    const prizes=screen.getAllByTestId("mystery-box-prize");
    expect(prizes).toHaveLength(3);
    expect(prizes[0]).toHaveTextContent("٦٠%");
    expect(prizes[2]).toHaveTextContent("أقل من 1%");
    expect(screen.getByRole("button",{name:"افتح بـ ٦٠ CC"})).toBeEnabled();
  });
  it("opens with coins only and reveals the prize the cashier system drew",async()=>{
    const fetchMock=vi.fn().mockResolvedValueOnce(catalog([box]))
      .mockResolvedValueOnce({ok:true,status:200,json:async()=>({ok:true,replayed:false,itemId:50,coinsCharged:60,balanceAfter:190,
        voucherCode:"CUT-"+"C".repeat(40),prize:{itemId:32,nameAr:"خصم 50% على الفيد",kind:"DISCOUNT_PERCENT",discountPercent:50}})})
      .mockResolvedValueOnce(catalog([box],190));
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"افتح بـ ٦٠ CC"}));
    expect(screen.getByText(/ورصيدك هيبقى ١٩٠ CC/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"افتح الصندوق"}));
    const result=await screen.findByTestId("mystery-box-result");
    expect(result).toHaveTextContent("خصم 50% على الفيد");
    expect(result).toHaveTextContent("١٩٠ CC");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({itemId:50,expectedCoins:60,idempotencyKey:expect.any(String)});
    // The store reloads, and the result stays on screen.
    await screen.findByRole("button",{name:"افتح بـ ٦٠ CC"});
    expect(screen.getByTestId("mystery-box-result")).toBeInTheDocument();
  });
  it("says nothing was charged when the box is refused",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(catalog([box]))
      .mockResolvedValueOnce({ok:false,status:409,json:async()=>({ok:false,code:"REWARD_PURCHASE_UNAVAILABLE"})})
      .mockResolvedValueOnce(catalog([{...box,stockState:"out_of_stock",prizes:[],purchaseAvailable:false}])));
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"افتح بـ ٦٠ CC"}));
    fireEvent.click(screen.getByRole("button",{name:"افتح الصندوق"}));
    expect(await screen.findByRole("alert")).toHaveTextContent("مفيش أي Coins اتخصمت");
    expect(await screen.findByText("خلص حاليًا")).toBeInTheDocument();
  });
  it("shows no box section while the cashier system sends none",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue({ok:true,status:200,json:async()=>({ok:true,balance:250,gemBalance:3,purchaseEnabled:true,items:[discount]})}));
    render(<RewardsMarketplace/>);
    await screen.findByRole("heading",{name:"خصم على الحلاقة"});
    expect(screen.queryByTestId("mystery-boxes")).toBeNull();
  });
});
