import {fireEvent,render,screen} from "@testing-library/react";
import {afterEach,describe,expect,it,vi} from "vitest";
import RewardsMarketplace from "./RewardsMarketplace";
import {priceLabel,effectLabel,reasonFor} from "./rewardLabels";

const discount={id:21,nameAr:"خصم على الحلاقة",nameEn:"Haircut 50% off",description:"",priceCoins:90,serviceId:9,
  stockState:"available",expiresAfterDays:30,canAfford:true,serviceMappingReady:true,purchaseAvailable:true,
  kind:"DISCOUNT_PERCENT",discountPercent:50,priceGems:0,canAffordGems:true};
const hairBeard={...discount,id:22,nameAr:"شعر ودقن مجانًا",nameEn:"Free hair and beard",priceCoins:200,
  kind:"FREE_SERVICE",discountPercent:null,priceGems:1};
const gemsOnly={...hairBeard,id:23,nameAr:"فوطة سخنة",nameEn:"Hot towel",priceCoins:0,priceGems:2};
const catalog=(items:unknown[],gemBalance:number|null=3,balance=250)=>({ok:true,status:200,
  json:async()=>({ok:true,balance,gemBalance,purchaseEnabled:true,items})});

describe("CUT CLUB rewards v2 on the website",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it("labels the price and what the voucher gives",()=>{
    expect(priceLabel(discount as never)).toBe("٩٠ CC");
    expect(priceLabel(hairBeard as never)).toBe("٢٠٠ CC + ١ جوهرة");
    expect(priceLabel(gemsOnly as never)).toBe("٢ جوهرتين");
    expect(effectLabel(discount as never)).toBe("خصم 50% على الخدمة");
    expect(effectLabel(hairBeard as never)).toBe("الخدمة مجانًا");
    expect(reasonFor({...gemsOnly,purchaseAvailable:false} as never,250,1)).toBe("جواهرك أقل من سعر المكافأة");
  });
  it("shows the gem balance, the discount and a coins-plus-gems price",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(catalog([discount,hairBeard])));
    render(<RewardsMarketplace/>);
    expect(await screen.findByRole("heading",{name:"خصم على الحلاقة"})).toBeInTheDocument();
    expect(screen.getByTestId("rewards-gem-balance")).toHaveTextContent("٣");
    expect(screen.getAllByTestId("reward-effect")[0]).toHaveTextContent("خصم 50% على الخدمة");
    expect(screen.getByRole("button",{name:"اشتري بـ ٢٠٠ CC + ١ جوهرة"})).toBeEnabled();
  });
  it("sends the agreed gems price for a gems-only reward and shows what is left",async()=>{
    const fetchMock=vi.fn()
      .mockResolvedValueOnce(catalog([gemsOnly]))
      .mockResolvedValueOnce({ok:true,status:200,json:async()=>({ok:true,replayed:false,itemId:23,coinsCharged:0,balanceAfter:250,
        voucherCode:"CUT-"+"A".repeat(40),gemsCharged:2,gemsAfter:1})})
      .mockResolvedValueOnce(catalog([{...gemsOnly,purchaseAvailable:false,canAffordGems:false}],1));
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"اشتري بـ ٢ جوهرتين"}));
    expect(screen.getByText(/وهيفضلك ١ جوهرة/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"تأكيد الشراء"}));
    expect(await screen.findByText(/اشتريت فوطة سخنة بـ ٢ جوهرتين/)).toBeInTheDocument();
    const sent=JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(sent).toEqual({itemId:23,expectedCoins:0,expectedGems:2,idempotencyKey:expect.any(String)});
    expect(await screen.findByRole("button",{name:"شراء فوطة سخنة: جواهرك أقل من سعر المكافأة"})).toBeDisabled();
  });
  it("keeps coins-only purchase bodies unchanged",async()=>{
    const fetchMock=vi.fn().mockResolvedValueOnce(catalog([discount]))
      .mockResolvedValueOnce({ok:true,status:200,json:async()=>({ok:true,replayed:false,itemId:21,coinsCharged:90,balanceAfter:160,voucherCode:"CUT-"+"B".repeat(40)})})
      .mockResolvedValueOnce(catalog([discount]));
    vi.stubGlobal("fetch",fetchMock);
    render(<RewardsMarketplace/>);
    fireEvent.click(await screen.findByRole("button",{name:"اشتري بـ ٩٠ CC"}));
    fireEvent.click(screen.getByRole("button",{name:"تأكيد الشراء"}));
    await screen.findByText(/اشتريت خصم على الحلاقة بـ ٩٠ CC/);
    expect(Object.keys(JSON.parse(fetchMock.mock.calls[1][1].body)).sort()).toEqual(["expectedCoins","idempotencyKey","itemId"]);
  });
});
