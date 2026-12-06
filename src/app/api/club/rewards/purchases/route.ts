import {NextRequest,NextResponse} from 'next/server';
import {casherMemberRequest,clubCookieNames,UpstreamClubError} from '@/lib/club/serverCasher';
import {rewardPurchaseHistoryResponse,rewardPurchaseRecoveryResponse} from '@/lib/club/rewardPurchaseContract';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});

/** Read-only committed receipt history. No mutation and no voucher secret. */
export async function GET(req:NextRequest){
  if(process.env.CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED!=='true')
    return reply({ok:false,code:'REWARD_PURCHASE_NOT_RELEASED'},403);
  const site=req.headers.get('sec-fetch-site');
  if(site&&site!=='same-origin')return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
  if(req.nextUrl.search)return reply({ok:false,code:'INVALID_REQUEST'},400);
  const requestKey=req.headers.get('x-cut-club-request-key');
  if(requestKey!==null&&!/^[A-Za-z0-9_-]{20,64}$/.test(requestKey))return reply({ok:false,code:'INVALID_REQUEST'},400);
  const token=req.cookies.get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false,code:'SESSION_REQUIRED'},401);
  try{
    const upstream=await casherMemberRequest('/rewards/purchases',requestKey===null?{sessionToken:token}:{sessionToken:token,rewardRequestKey:requestKey});
    const result=(requestKey===null?rewardPurchaseHistoryResponse:rewardPurchaseRecoveryResponse).safeParse(upstream);
    if(!result.success)return reply({ok:false,code:'UPSTREAM_INVALID'},502);
    return reply(result.data);
  }catch(e){
    if(e instanceof UpstreamClubError&&e.status===401)return reply({ok:false,code:'SESSION_REQUIRED'},401);
    return reply({ok:false,code:'REWARD_HISTORY_UNAVAILABLE'},503);
  }
}
