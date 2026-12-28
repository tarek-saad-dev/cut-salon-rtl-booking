import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { casherMemberRequest, clubCookieNames, UpstreamClubError } from '@/lib/club/serverCasher';
import { clubSchoolJoinRequest, clubSchoolResponse } from '@/lib/club/clubSchool';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', 'X-Robots-Tag': 'noindex' };
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });

/** The signed-in member's school or university. Identity comes from the cookie session alone. */
async function call(method: 'GET' | 'POST' | 'DELETE', body?: unknown) {
  const token = (await cookies()).get(clubCookieNames.session)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return reply({ ok: false, code: 'SESSION_REQUIRED' }, 401);
  try {
    const parsed = clubSchoolResponse.safeParse(await casherMemberRequest('/school', { method, body, sessionToken: token }));
    if (!parsed.success) return reply({ ok: false, code: 'UPSTREAM_INVALID' }, 502);
    return reply(parsed.data);
  } catch (e) {
    if (e instanceof UpstreamClubError && [400, 401, 403, 404, 409, 429].includes(e.status)) return reply({ ok: false, code: e.code }, e.status);
    return reply({ ok: false, code: 'CUT_CLUB_UNAVAILABLE' }, 503);
  }
}

export async function GET() { return call('GET'); }

export async function POST(req: NextRequest) {
  const parsed = clubSchoolJoinRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ ok: false, code: 'BAD_REQUEST' }, 400);
  return call('POST', parsed.data);
}

export async function DELETE() { return call('DELETE'); }
