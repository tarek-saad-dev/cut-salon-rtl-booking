import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { casherMemberRequest, clubCookieNames, UpstreamClubError } from '@/lib/club/serverCasher';
import { CLUB_SESSION_MAX_AGE_SECONDS, CLUB_SESSION_REFRESH_MARKER } from '@/lib/club/clubSession';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noCache = { 'Cache-Control': 'private, no-store, max-age=0', 'X-Robots-Tag': 'noindex' };
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };
const me = z.object({
  ok: z.literal(true),
  phone: z.string().regex(/^01[0125]\d{8}$/),
  name: z.string().min(2).max(80).nullable(),
  linkStatus: z.enum(['ACTIVE', 'UNLINKED', 'REVIEW_REQUIRED']),
  maySpend: z.boolean(),
}).strict();

/**
 * Who this browser is signed in as, for the booking contact step. Also slides the
 * sign-in cookie forward, so a regular visitor stays signed in.
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get(clubCookieNames.session)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return NextResponse.json({ ok: false, code: 'SESSION_REQUIRED' }, { status: 200, headers: noCache });
  }
  try {
    const parsed = me.safeParse(await casherMemberRequest('/me', { sessionToken: token }));
    if (!parsed.success) return NextResponse.json({ ok: false, code: 'SESSION_REQUIRED' }, { status: 200, headers: noCache });
    const answer = NextResponse.json(parsed.data, { headers: noCache });
    answer.cookies.set(clubCookieNames.session, token, { ...cookieOptions, maxAge: CLUB_SESSION_MAX_AGE_SECONDS });
    answer.cookies.set(CLUB_SESSION_REFRESH_MARKER, '1', { ...cookieOptions, maxAge: 86400 });
    return answer;
  } catch (err) {
    if (err instanceof UpstreamClubError && err.status === 401) {
      const answer = NextResponse.json({ ok: false, code: 'SESSION_REQUIRED' }, { status: 200, headers: noCache });
      answer.cookies.set(clubCookieNames.session, '', { ...cookieOptions, maxAge: 0 });
      return answer;
    }
    return NextResponse.json({ ok: false, code: 'CUT_CLUB_UNAVAILABLE' }, { status: 200, headers: noCache });
  }
}
