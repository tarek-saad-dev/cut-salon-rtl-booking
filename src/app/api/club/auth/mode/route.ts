import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { casherMemberRequest } from '@/lib/club/serverCasher';
import { messageConfirmationReleaseEnabled, verifiedMessageDestination, canResumeMessageConfirmation, MESSAGE_PENDING_COOKIE } from '@/lib/club/messageConfirmation';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const noCache={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex'};

/**
 * Whether sign-in asks for a WhatsApp code right now (the cashier's CUT_CLUB_OTP_DISABLED switch), so the
 * buttons can say «دخول» instead of «ابعت كود». When the cashier can't be asked, the code is assumed.
 */
export async function GET(){
  try{
    const raw=await casherMemberRequest('/auth/mode') as Record<string,unknown>|null;
    const released=messageConfirmationReleaseEnabled();
    const messageConfirmationAvailable=verifiedMessageDestination(raw,released)!==null;
    // Cookie value never leaves the BFF. Mode reports only a resume hint, and
    // only for the released, verified alternate capability; poll is authoritative.
    const resumePending=messageConfirmationAvailable&&canResumeMessageConfirmation(raw,released,(await cookies()).get(MESSAGE_PENDING_COOKIE)?.value);
    return NextResponse.json({ok:true,otpRequired:raw?.otpRequired!==false,messageConfirmationAvailable,...(resumePending?{resumePending:true}:{})},{headers:noCache});
  }catch{
    return NextResponse.json({ok:true,otpRequired:true,messageConfirmationAvailable:false},{headers:noCache});
  }
}
