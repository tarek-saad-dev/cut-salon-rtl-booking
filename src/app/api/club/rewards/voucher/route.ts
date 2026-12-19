import {NextRequest,NextResponse} from 'next/server';
import {casherMemberRequest,clubCookieNames,UpstreamClubError} from '@/lib/club/serverCasher';
import {rewardVoucherResponse} from '@/lib/club/rewardPurchaseContract';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
export async function GET(req:NextRequest){
  if(process.env.CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED!=='true'||process.env.CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED!=='true')
    return reply({ok:false,code:'REWARD_PURCHASE_NOT_RELEASED'},403);
  const site=req.headers.get('sec-fetch-site');
  if(site&&site!=='same-origin')return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
  const raw=req.headers.get('x-cut-club-inventory-id'),id=Number(raw);
  if(req.nextUrl.search||!raw||!/^[1-9][0-9]{0,9}$/.test(raw)||id>2147483647)return reply({ok:false,code:'INVALID_REQUEST'},400);
  const token=req.cookies.get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false,code:'SESSION_REQUIRED'},401);
  try{
    const result=rewardVoucherResponse.safeParse(await casherMemberRequest('/rewards/voucher',{sessionToken:token,rewardInventoryId:id}));
    if(!result.success||result.data.voucher.inventoryId!==id)return reply({ok:false,code:'VOUCHER_UNAVAILABLE'},502);
    return reply(result.data);
  }catch(e){
    if(e instanceof UpstreamClubError&&(e.status===401||e.status===404))
      return reply({ok:false,code:e.status===401?'SESSION_REQUIRED':'VOUCHER_UNAVAILABLE'},e.status);
    return reply({ok:false,code:'VOUCHER_UNAVAILABLE'},503);
  }
}
