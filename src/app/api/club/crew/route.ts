import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { casherMemberRequest, clubCookieNames, UpstreamClubError } from '@/lib/club/serverCasher';
import { clubCrewPreviewResponse, clubCrewRemoveRequest, clubCrewRequest, clubSchoolResponse, crewCode } from '@/lib/club/clubSchool';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', 'X-Robots-Tag': 'noindex' };
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });
const fail = (e: unknown) => (e instanceof UpstreamClubError && [400, 401, 403, 404, 409, 429].includes(e.status)
  ? reply({ ok: false, code: e.code }, e.status) : reply({ ok: false, code: 'CUT_CLUB_UNAVAILABLE' }, 503));

/** What an invite link opens: the crew's name, university, founder's first name and seats. No sign-in needed. */
export async function GET(req: NextRequest) {
  const code = crewCode.safeParse(req.nextUrl.searchParams.get('code') ?? '');
  if (!code.success) return reply({ ok: false, code: 'CREW_CODE_INVALID' }, 400);
  try {
    const parsed = clubCrewPreviewResponse.safeParse(await casherMemberRequest(`/crew?code=${encodeURIComponent(code.data)}`));
    return parsed.success ? reply(parsed.data) : reply({ ok: false, code: 'UPSTREAM_INVALID' }, 502);
  } catch (e) { return fail(e); }
}

/** Found a crew or join one by code, or (DELETE) the founder frees a seat. Identity comes from the cookie session alone. */
async function member(method: 'POST' | 'DELETE', body: unknown) {
  const token = (await cookies()).get(clubCookieNames.session)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return reply({ ok: false, code: 'SESSION_REQUIRED' }, 401);
  try {
    const parsed = clubSchoolResponse.safeParse(await casherMemberRequest('/crew', { method, body, sessionToken: token }));
    return parsed.success ? reply(parsed.data) : reply({ ok: false, code: 'UPSTREAM_INVALID' }, 502);
  } catch (e) { return fail(e); }
}

export async function POST(req: NextRequest) {
  const parsed = clubCrewRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ ok: false, code: 'BAD_REQUEST' }, 400);
  return member('POST', parsed.data);
}

export async function DELETE(req: NextRequest) {
  const parsed = clubCrewRemoveRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ ok: false, code: 'BAD_REQUEST' }, 400);
  return member('DELETE', parsed.data);
}
