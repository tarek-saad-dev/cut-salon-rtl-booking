import {NextRequest,NextResponse} from 'next/server';
import {casherMemberRequest,clubCookieNames,UpstreamClubError} from '@/lib/club/serverCasher';
import {rewardIntentAction,rewardIntentResponse} from '@/lib/club/rewardPurchaseContract';
import {sameOrigin,readBounded} from '@/lib/club/rewardRequestGuards';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
async function request(req:NextRequest,mutating:boolean){
  if(process.env.CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED!=='true'||
     process.env.CUT_CLUB_WEBSITE_STAGING_INTENT_ENABLED!=='true')
    return reply({ok:false,code:'REWARD_PURCHASE_NOT_RELEASED'},403);
  const site=req.headers.get('sec-fetch-site');
  if((site&&site!=='same-origin')||(mutating&&!sameOrigin(req)))return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
  if(req.nextUrl.search)return reply({ok:false,code:'INVALID_REQUEST'},400);
  const token=req.cookies.get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false,code:'SESSION_REQUIRED'},401);
  let action:import('zod').z.infer<typeof rewardIntentAction>|undefined;
  if(mutating){
    try{
      const parsed=rewardIntentAction.safeParse(await readBounded(req));
      if(!parsed.success)return reply({ok:false,code:'INVALID_REQUEST'},400);
      action=parsed.data;
    }catch{return reply({ok:false,code:'INVALID_REQUEST'},400);}
  }
  try{
    const upstream=await casherMemberRequest('/rewards/intent',action?{method:'POST',sessionToken:token,body:action}:{sessionToken:token});
    const parsed=rewardIntentResponse.safeParse(upstream);
    if(!parsed.success)return reply({ok:false,code:'INTENT_RESULT_UNCONFIRMED'},502);
    const intent=parsed.data.intent;
    const valid=action?.action==='prepare'
      ? 'requestKey' in intent&&intent.itemId===action.itemId&&intent.expectedCoins===action.expectedCoins
      : action?.action==='cancel'?intent.status==='CANCELLED'
      : action?.action==='acknowledge'?intent.status==='ACKNOWLEDGED'
      : intent.status==='NONE'||'requestKey' in intent;
    if(!valid)return reply({ok:false,code:'INTENT_RESULT_UNCONFIRMED'},502);
    return reply(parsed.data);
  }catch(e){
    if(e instanceof UpstreamClubError){
      if(e.status===401)return reply({ok:false,code:'SESSION_REQUIRED'},401);
      if(e.status===403)return reply({ok:false,code:'REWARD_PURCHASE_NOT_RELEASED'},403);
      if(e.status===409)return reply({ok:false,code:'REWARD_INTENT_UNAVAILABLE'},409);
      if(e.status===400)return reply({ok:false,code:'INVALID_REQUEST'},400);
    }
    return reply({ok:false,code:'INTENT_RESULT_UNCONFIRMED'},503);
  }
}
export async function GET(req:NextRequest){return request(req,false);}
export async function POST(req:NextRequest){return request(req,true);}
