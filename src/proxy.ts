import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_HEADER } from "@/lib/localeHeader";


export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, "en");
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/en", "/en/:path*"] };
