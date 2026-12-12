import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, isLocale, locales, pickLocaleFromHeader } from "@/lib/i18n";

/**
 * Locale routing. Every page lives under /en or /tr. Requests without a
 * locale prefix are redirected using (1) the NEXT_LOCALE cookie set by the
 * language switcher, then (2) Accept-Language, then (3) the default locale.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return NextResponse.next();

  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = cookie && isLocale(cookie) ? cookie : pickLocaleFromHeader(request.headers.get("accept-language"));

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip API routes (large multipart uploads must bypass the proxy body limit),
  // Next internals, and any path containing a file extension (assets, robots, sitemap).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
