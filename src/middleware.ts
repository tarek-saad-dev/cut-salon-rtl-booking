import { NextResponse, type NextRequest } from "next/server";
import { CLUB_SESSION_MAX_AGE_SECONDS, CLUB_SESSION_REFRESH_MARKER } from "@/lib/club/clubSession";

/**
 * Keeps a signed-in CUT CLUB visitor signed in: once a day, on CUT CLUB and booking
 * pages only, the session cookie gets a fresh 180-day life. The cashier slides the
 * session itself on use, so a dead token stays dead; this only stops the browser
 * from dropping a live one.
 */
export function middleware(req: NextRequest) {
  const name = process.env.NODE_ENV === "production" ? "__Host-cutclub_session" : "cutclub_session";
  const token = req.cookies.get(name)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token) || req.cookies.get(CLUB_SESSION_REFRESH_MARKER)) {
    return NextResponse.next();
  }
  const res = NextResponse.next();
  const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
  res.cookies.set(name, token, { ...options, maxAge: CLUB_SESSION_MAX_AGE_SECONDS });
  res.cookies.set(CLUB_SESSION_REFRESH_MARKER, "1", { ...options, maxAge: 86400 });
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const config = { matcher: ["/club", "/club/:path*", "/book", "/book/:path*"] };
