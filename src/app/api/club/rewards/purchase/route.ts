import {NextRequest,NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {
  casherMemberRequest,clubCookieNames,clubRewardPurchaseResponse,UpstreamClubError,
} from '@/lib/club/serverCasher';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex'};
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
const sameOrigin=(req:NextRequest)=>{
  // Never derive the trust boundary from Host headers a remote browser controls.
  const expected=process.env.CUT_CLUB_PUBLIC_ORIGIN||
    (process.env.NODE_ENV==='production'?'https://cutsaloon.com':req.nextUrl.origin);
  return req.headers.get('origin')===expected&&req.headers.get('content-type')?.startsWith('application/json')===true;
};
const KEY=/^[A-Za-z0-9_-]{20,64}$/;

/**
 * Buy one CUT CLUB reward with the signed-in member's own coins (and gems, when the reward costs gems),
 * or open a mystery box with coins; the box's prize comes back on the receipt.
 * The member comes only from the session cookie; no clientId, branch or price
 * override. Casher re-checks stock, balance and the exact price in one transaction.
 */
export async function POST(req:NextRequest){
  if(!sameOrigin(req))return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
  const token=(await cookies()).get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false,code:'SESSION_REQUIRED'},401);
  let body:unknown;
  try{body=await req.json();}catch{return reply({ok:false,code:'INVALID_REQUEST'},400);}
  if(!body||typeof body!=='object'||Array.isArray(body))return reply({ok:false,code:'INVALID_REQUEST'},400);
  // Rewards v2: a reward priced in gems also carries the gems price the member agreed to.
  const keys=Object.keys(body).sort().join(',');
  const withGems=keys==='expectedCoins,expectedGems,idempotencyKey,itemId';
  if(keys!=='expectedCoins,idempotencyKey,itemId'&&!withGems)return reply({ok:false,code:'INVALID_REQUEST'},400);
  const {itemId,expectedCoins,idempotencyKey,expectedGems}=body as Record<string,unknown>;
  const gems=withGems?expectedGems:0;
  if(!Number.isSafeInteger(itemId)||(itemId as number)<1||typeof idempotencyKey!=='string'||!KEY.test(idempotencyKey)||
     typeof expectedCoins!=='number'||!Number.isFinite(expectedCoins)||expectedCoins<0||
     Number(expectedCoins.toFixed(2))!==expectedCoins||
     typeof gems!=='number'||!Number.isSafeInteger(gems)||gems<0||gems>1000||
     (withGems&&gems===0)||(expectedCoins<=0&&gems<=0))
    return reply({ok:false,code:'INVALID_REQUEST'},400);
  try{
    const result=clubRewardPurchaseResponse.safeParse(await casherMemberRequest('/rewards/purchase',{
      method:'POST',sessionToken:token,
      body:withGems?{itemId,expectedCoins,expectedGems:gems,idempotencyKey}:{itemId,expectedCoins,idempotencyKey},
    }));
    if(!result.success)return reply({ok:false,code:'UPSTREAM_INVALID'},502);
    const {receipt,replayed}=result.data;
    return reply({ok:true,replayed,itemId:receipt.itemId,coinsCharged:receipt.coinsCharged,
      balanceAfter:receipt.balanceAfter,voucherCode:receipt.voucherCode,
      ...(receipt.gemsCharged!==undefined?{gemsCharged:receipt.gemsCharged}:{}),
      ...(receipt.gemsAfter!==undefined?{gemsAfter:receipt.gemsAfter}:{}),
      ...(receipt.prize!==undefined?{prize:receipt.prize}:{})});
  }catch(e){
    if(e instanceof UpstreamClubError&&[400,401,403,409].includes(e.status))
      return reply({ok:false,code:e.code},e.status);
    return reply({ok:false,code:'CUT_CLUB_UNAVAILABLE'},503);
  }
}
