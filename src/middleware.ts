import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isShopLocale, LOCALE_COOKIE } from "@/i18n/config";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const CSRF_SKIP_PREFIXES = [
  "/api/payments/zarinpal",
  "/api/health",
];

function sameSite(req: NextRequest): boolean {
  const host = req.headers.get("host");
  if (!host) return true;
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }
  if (process.env.NODE_ENV !== "production") {
    return true;
  }
  return false;
}

function applySecurityHeaders(res: NextResponse): void {
  if (process.env.NODE_ENV === "production") {
    res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }
  const csp = [
    "default-src 'self'",
    "img-src 'self' data: blob: https:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "connect-src 'self' https:",
    "font-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  res.headers.set("Content-Security-Policy", csp);
}

export function middleware(req: NextRequest): NextResponse {
  const path = req.nextUrl.pathname;
  if (
    MUTATING.has(req.method) &&
    path.startsWith("/api/") &&
    !CSRF_SKIP_PREFIXES.some((p) => path.startsWith(p)) &&
    !sameSite(req)
  ) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const cookieLocale = req.cookies.get(LOCALE_COOKIE)?.value;
  const requestHeaders = new Headers(req.headers);
  if (isShopLocale(cookieLocale)) {
    requestHeaders.set("x-shop-locale", cookieLocale);
  }

  const res = NextResponse.next({
    request: { headers: requestHeaders },
  });

  applySecurityHeaders(res);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};