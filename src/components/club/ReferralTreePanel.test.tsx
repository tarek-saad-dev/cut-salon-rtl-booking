import {render,screen,waitFor} from "@testing-library/react";
import {afterEach,describe,expect,it,vi} from "vitest";
import ReferralTreePanel from "./ReferralTreePanel";
import {clubReferralTreeResponse} from "@/lib/club/clubReferralTree";

const respond=(status:number,body:unknown)=>vi.stubGlobal("fetch",vi.fn().mockResolvedValue({ok:status<300,status,json:async()=>body}));
const tree={status:"ACTIVE",me:{name:"عمرو"},size:4,direct:3,level2:1,
  nodes:[{id:"n1",parent:"me",depth:1,name:"باسل",joinedMonth:"2026-11",returned:true},
    {id:"n2",parent:"me",depth:1,name:"دينا",joinedMonth:"2026-11",returned:false},
    {id:"n3",parent:"me",depth:1,name:"فادي",joinedMonth:"2026-12",returned:false},
    {id:"n4",parent:"n1",depth:2,name:"كمال",joinedMonth:"2026-12",returned:false}],
  milestones:{depth:2,steps:[{size:3,coins:20,gems:1,titleAr:"صانع شبكة",reached:true},{size:10,coins:0,gems:2,titleAr:"سفير CUT",reached:false}],
    next:{size:10,needed:6,coins:0,gems:2,titleAr:"سفير CUT"},title:"صانع شبكة"},
  earned:{coins:40,gems:1},rules:{secondVisitFriendCoins:15,secondVisitReferrerCoins:15,level2Coins:5},
  history:[{id:"h1",title:"شجرتك كبرت",coins:20,gems:1,titleAr:"صانع شبكة",at:"2026-12-24T10:00:00.000Z"}]};

describe("CUT CLUB member referral tree",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it("accepts Casher's tree answer and refuses anything extra or with ids",()=>{
    expect(clubReferralTreeResponse.safeParse({ok:true,tree}).success).toBe(true);
    expect(clubReferralTreeResponse.safeParse({ok:true,tree:{status:"LINK_REQUIRED"}}).success).toBe(true);
    expect(clubReferralTreeResponse.safeParse({ok:true,tree:{...tree,nodes:[{...tree.nodes[0],clientId:7}]}}).success).toBe(false);
    expect(clubReferralTreeResponse.safeParse({ok:true,tree:{...tree,nodes:[{...tree.nodes[0],id:"7"}]}}).success).toBe(false);
    expect(clubReferralTreeResponse.safeParse({ok:true,tree:{...tree,phone:"0100"}}).success).toBe(false);
  });
  it("shows the member on top, friends under them and friends' friends under those",async()=>{
    respond(200,{ok:true,tree});
    render(<ReferralTreePanel/>);
    expect(await screen.findByTestId("club-referral-tree-size")).toHaveTextContent("٤");
    expect(screen.getByText("عمرو (انت)")).toBeInTheDocument();
    expect(screen.getByRole("list",{name:"أصحاب باسل"})).toHaveTextContent("كمال");
    expect(screen.getByTestId("club-referral-tree-title")).toHaveTextContent("صانع شبكة");
    expect(screen.getByTestId("club-referral-tree-next")).toHaveTextContent("فاضل ٦ وشجرتك توصل ١٠، وتاخد ٢ جوهرة ولقب «سفير CUT»");
    expect(screen.getAllByText("رجع تاني")).toHaveLength(1);
    expect(screen.getByText(/لما صاحبك يرجع زيارة تانية: انت تاخد ١٥ كوين وهو ياخد ١٥/)).toBeInTheDocument();
  });
  it("invites the member to share when the tree is empty",async()=>{
    respond(200,{ok:true,tree:{...tree,size:0,direct:0,level2:0,nodes:[],milestones:{...tree.milestones,title:null,steps:tree.milestones.steps.map(s=>({...s,reached:false})),next:{size:3,needed:3,coins:20,gems:1,titleAr:"صانع شبكة"}}}});
    render(<ReferralTreePanel/>);
    expect(await screen.findByText(/لسه محدش دخل شجرتك/)).toBeInTheDocument();
  });
  it("shows nothing while switched off, signed out or not linked",async()=>{
    for(const [status,body] of [[503,{ok:false,code:"TREE_NOT_RELEASED"}],[401,{ok:false}],[200,{ok:true,tree:{status:"LINK_REQUIRED"}}]] as const){
      respond(status,body);
      const {container,unmount}=render(<ReferralTreePanel/>);
      await waitFor(()=>expect(container).toBeEmptyDOMElement());
      unmount();
    }
  });
});
