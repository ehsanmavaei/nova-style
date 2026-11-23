import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isShopLocale, LOCALE_COOKIE, type ShopLocale } from "@/i18n/config";
import { isNonLocalizedPath, isUnprefixedStorefrontPath, localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { edgeErrorMessage } from "@/lib/i18n/edge-errors";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const CSRF_SKIP_PREFIXES = [
  "/api/payments/zarinpal",
  "/api/health",
];

const SKIP_REDIRECT_PREFIXES = ["/admin", "/api", "/_next", "/fonts"];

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

function localeFromPathname(pathname: string): ShopLocale | null {
  const m = pathname.match(/^\/(fa|en)(\/|$)/);
  const loc = m?.[1];
  return isShopLocale(loc) ? loc : null;
}

function localeFromReferer(referer: string | null): ShopLocale | null {
  if (!referer) {
    return null;
  }
  try {
    return localeFromPathname(new URL(referer).pathname);
  } catch {
    return null;
  }
}

function setLocaleCookie(res: NextResponse, locale: ShopLocale, secure: boolean): void {
  res.cookies.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
}

function shouldSkipRedirect(pathname: string): boolean {
  if (pathname === "/favicon.ico" || pathname === "/robots.txt" || pathname === "/sitemap.xml") {
    return true;
  }
  if (SKIP_REDIRECT_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return true;
  }
  if (isNonLocalizedPath(pathname)) {
    return true;
  }
  return false;
}

export function middleware(req: NextRequest): NextResponse {
  const path = req.nextUrl.pathname;

  if (
    MUTATING.has(req.method) &&
    path.startsWith("/api/") &&
    !CSRF_SKIP_PREFIXES.some((p) => path.startsWith(p)) &&
    !sameSite(req)
  ) {
    return NextResponse.json(
      { error: edgeErrorMessage("forbidden", req.cookies.get(LOCALE_COOKIE)?.value) },
      { status: 403 },
    );
  }

  const secure = process.env.NODE_ENV === "production";
  const pathLocale = localeFromPathname(path);
  const cookieLocale = req.cookies.get(LOCALE_COOKIE)?.value;

  if (!shouldSkipRedirect(path)) {
    if (pathLocale) {
      const requestHeaders = new Headers(req.headers);
      requestHeaders.set("x-pathname", path);
      requestHeaders.set("x-shop-locale", pathLocale);
      const res = NextResponse.next({ request: { headers: requestHeaders } });
      if (cookieLocale !== pathLocale) {
        setLocaleCookie(res, pathLocale, secure);
      }
      applySecurityHeaders(res);
      return res;
    }

    if (isUnprefixedStorefrontPath(path)) {
      if (isShopLocale(cookieLocale)) {
        const localized = localizeStorefrontPath(path, cookieLocale);
        const url = req.nextUrl.clone();
        url.pathname = localized;
        const res = NextResponse.redirect(url, 308);
        applySecurityHeaders(res);
        return res;
      }

      const url = req.nextUrl.clone();
      url.pathname = "/api/storefront/locale-redirect";
      url.searchParams.set("path", path);
      const res = NextResponse.redirect(url, 307);
      applySecurityHeaders(res);
      return res;
    }
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", path);
  const headerLocale = pathLocale ?? (isShopLocale(cookieLocale) ? cookieLocale : null);
  if (headerLocale) {
    requestHeaders.set("x-shop-locale", headerLocale);
  }

  if (path.startsWith("/api/admin")) {
    const existingHeader = requestHeaders.get("x-shop-locale");
    if (!isShopLocale(existingHeader) && isShopLocale(cookieLocale)) {
      requestHeaders.set("x-shop-locale", cookieLocale);
    }
  }

  if (path.startsWith("/api/") && !path.startsWith("/api/admin")) {
    const existingHeader = requestHeaders.get("x-shop-locale");
    if (!isShopLocale(existingHeader)) {
      const fromReferer = localeFromReferer(req.headers.get("referer"));
      const apiLocale =
        fromReferer ?? (isShopLocale(cookieLocale) ? cookieLocale : null) ?? pathLocale;
      if (apiLocale) {
        requestHeaders.set("x-shop-locale", apiLocale);
      }
    }
  }

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  applySecurityHeaders(res);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};