import {render,screen} from "@testing-library/react";
import {afterEach,describe,expect,it,vi} from "vitest";
import ReferralCodePanel from "./ReferralCodePanel";

const CODE="CUT-0123456789ABCDEF01234567";
const respond=(status:number,body:unknown)=>vi.stubGlobal("fetch",vi.fn().mockResolvedValue({ok:status<300,status,json:async()=>body}));
describe("CUT CLUB member referral code",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it("shows the member's own code with copy and a WhatsApp message carrying it",async()=>{
    respond(200,{ok:true,referral:{status:"ACTIVE",code:CODE,canActivate:false,summary:{successfulReferrals:3,availableRewards:0,usedRewards:0}}});
    render(<ReferralCodePanel/>);
    expect(await screen.findByText(CODE)).toBeInTheDocument();
    expect(screen.getByRole("button",{name:"انسخ الكود"})).toBeInTheDocument();
    const wa=screen.getByRole("link",{name:"ابعته واتساب"});
    expect(decodeURIComponent(wa.getAttribute("href")!)).toContain(CODE);
    expect(screen.getByText("٣")).toBeInTheDocument();
  });
  it("explains the code comes with the first paid visit",async()=>{
    respond(200,{ok:true,referral:{status:"NOT_ACTIVATED",code:null,canActivate:false,summary:{successfulReferrals:0,availableRewards:0,usedRewards:0}}});
    render(<ReferralCodePanel/>);
    expect(await screen.findByText("كودك هيتفعّل مع أول زيارة مدفوعة")).toBeInTheDocument();
  });
  it("asks an unlinked account to link at the salon",async()=>{
    respond(200,{ok:true,referral:{status:"LINK_REQUIRED",code:null}});
    render(<ReferralCodePanel/>);
    expect(await screen.findByText("حسابك لسه مش مربوط بسجلك في الصالون")).toBeInTheDocument();
  });
  it("asks a visitor to sign in and shows no code",async()=>{
    respond(401,{ok:false,code:"SESSION_REQUIRED"});
    render(<ReferralCodePanel/>);
    expect(await screen.findByRole("link",{name:"تسجيل الدخول"})).toBeInTheDocument();
    expect(screen.queryByTestId("club-referral-code")).toBeNull();
  });
  it("keeps the not-available message while referrals are switched off",async()=>{
    respond(503,{ok:false,code:"REFERRALS_NOT_RELEASED"});
    render(<ReferralCodePanel/>);
    expect(await screen.findByText("كود الدعوة مش متاح حاليًا")).toBeInTheDocument();
  });
});
