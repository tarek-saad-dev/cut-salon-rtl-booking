// Pure request-validation helpers, imported by server route handlers only.
// No secrets or upstream access; use a type-only NextRequest import.
import type {NextRequest} from 'next/server';

const MAX_BYTES=1024;

export function sameOrigin(req:NextRequest){
  const expected=process.env.CUT_CLUB_PUBLIC_ORIGIN||
    (process.env.NODE_ENV==='production'?'https://cutsaloon.com':req.nextUrl.origin);
  const site=req.headers.get('sec-fetch-site');
  return req.headers.get('origin')===expected && (!site||site==='same-origin') &&
    req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()==='application/json';
}
export async function readBounded(req:NextRequest):Promise<unknown>{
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

