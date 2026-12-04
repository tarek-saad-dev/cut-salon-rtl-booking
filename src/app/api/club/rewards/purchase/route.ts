import {NextRequest,NextResponse} from 'next/server';
import {casherMemberRequest,clubCookieNames,UpstreamClubError} from '@/lib/club/serverCasher';
import {rewardPurchaseRequest,rewardPurchaseResponse} from '@/lib/club/rewardPurchaseContract';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const failure=(code:string,status:number)=>reply({ok:false,code},status);
const MAX_BYTES=1024;

function sameOrigin(req:NextRequest){
  const expected=process.env.CUT_CLUB_PUBLIC_ORIGIN||
    (process.env.NODE_ENV==='production'?'https://cutsaloon.com':req.nextUrl.origin);
  const site=req.headers.get('sec-fetch-site');
  return req.headers.get('origin')===expected && (!site||site==='same-origin') &&
    req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()==='application/json';
}
async function readBounded(req:NextRequest):Promise<unknown>{
  const length=req.headers.get('content-length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BYTES))throw Error('INVALID_LENGTH');
  const reader=req.body?.getReader();
  if(!reader)throw Error('EMPTY_BODY');
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let total=0,text='';
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>MAX_BYTES){await reader.cancel();throw Error('BODY_TOO_LARGE');}
      text+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(text+decoder.decode());
  }finally{reader.releaseLock();}
}

/** Staging companion only. No UI exposure until separate readiness and release review.
 * Casher still independently requires its exact staging DB/login and feature flag.
 */
export async function POST(req:NextRequest){
  if(process.env.CUT_CLUB_WEBSITE_STAGING_PURCHASE_ENABLED!=='true')
    return failure('REWARD_PURCHASE_NOT_RELEASED',403);
  if(!sameOrigin(req))return failure('ORIGIN_REQUIRED',403);
  const token=req.cookies.get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return failure('SESSION_REQUIRED',401);
  let raw:unknown;
  try{raw=await readBounded(req);}catch{return failure('INVALID_REQUEST',400);}
  const parsed=rewardPurchaseRequest.safeParse(raw);
  if(!parsed.success)return failure('INVALID_REQUEST',400);
  try{
    const rawReceipt=await casherMemberRequest('/rewards/purchase',{
      method:'POST',body:parsed.data,sessionToken:token,
    });
    const result=rewardPurchaseResponse.safeParse(rawReceipt);
    // An invalid/ambiguous upstream response may follow a committed purchase.
    // Never tell callers to generate a new key after this error.
    if(!result.success||result.data.receipt.itemId!==parsed.data.itemId||
       result.data.receipt.coinsCharged!==parsed.data.expectedCoins)
      return failure('PURCHASE_RESULT_UNCONFIRMED',502);
    return reply(result.data);
  }catch(e){
    if(e instanceof UpstreamClubError){
      if(e.status===401)return failure('SESSION_REQUIRED',401);
      if(e.status===403)return failure('REWARD_PURCHASE_NOT_RELEASED',403);
      if(e.status===409)return failure('REWARD_PURCHASE_UNAVAILABLE',409);
      if(e.status===400)return failure('INVALID_REQUEST',400);
    }
    return failure('PURCHASE_RESULT_UNCONFIRMED',503);
  }
}
