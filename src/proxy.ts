import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_HEADER } from "@/lib/localeHeader";
import { CLUB_SESSION_MAX_AGE_SECONDS, CLUB_SESSION_REFRESH_MARKER } from "@/lib/club/clubSession";

/**
 * Keeps a signed-in CUT CLUB visitor signed in: once a day, on CUT CLUB and booking
 * pages only, the session cookie gets a fresh 180-day life. The cashier slides the
 * session itself on use, so a dead token stays dead; this only stops the browser
 * from dropping a live one.
 */
function refreshClubSession(request: NextRequest, res: NextResponse): NextResponse {
  const p = request.nextUrl.pathname;
  const clubOrBooking = p === "/club" || p.startsWith("/club/") || p === "/book" || p.startsWith("/book/");
  if (!clubOrBooking) return res;
  const name = process.env.NODE_ENV === "production" ? "__Host-cutclub_session" : "cutclub_session";
  const token = request.cookies.get(name)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token) || request.cookies.get(CLUB_SESSION_REFRESH_MARKER)) return res;
  const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
  res.cookies.set(name, token, { ...options, maxAge: CLUB_SESSION_MAX_AGE_SECONDS });
  res.cookies.set(CLUB_SESSION_REFRESH_MARKER, "1", { ...options, maxAge: 86400 });
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export function proxy(request: NextRequest) {
  const p = request.nextUrl.pathname;
  if (p === "/en" || p.startsWith("/en/")) {
    const headers = new Headers(request.headers);
    headers.set(LOCALE_HEADER, "en");
    return NextResponse.next({ request: { headers } });
  }
  return refreshClubSession(request, NextResponse.next());
}

export const config = { matcher: ["/en", "/en/:path*", "/club", "/club/:path*", "/book", "/book/:path*"] };
