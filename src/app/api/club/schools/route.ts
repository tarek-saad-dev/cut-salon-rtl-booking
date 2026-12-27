import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { casherMemberRequest, clubCookieNames, UpstreamClubError } from '@/lib/club/serverCasher';
import { clubSchoolSearchResponse } from '@/lib/club/clubSchool';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', 'X-Robots-Tag': 'noindex' };
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });

/** Search schools to join. Members only, so the list isn't open to scraping. */
export async function GET(req: NextRequest) {
  const token = (await cookies()).get(clubCookieNames.session)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return reply({ ok: false, code: 'SESSION_REQUIRED' }, 401);
  const q = String(req.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 80);
  const k = req.nextUrl.searchParams.get('kind');
  const params = new URLSearchParams({ q });
  if (k === 'SCHOOL' || k === 'UNIVERSITY') params.set('kind', k);
  try {
    const parsed = clubSchoolSearchResponse.safeParse(await casherMemberRequest(`/schools?${params.toString()}`, { sessionToken: token }));
    if (!parsed.success) return reply({ ok: false, code: 'UPSTREAM_INVALID' }, 502);
    return reply(parsed.data);
  } catch (e) {
    if (e instanceof UpstreamClubError && [400, 401, 403, 404].includes(e.status)) return reply({ ok: false, code: e.code }, e.status);
    return reply({ ok: false, code: 'CUT_CLUB_UNAVAILABLE' }, 503);
  }
}
