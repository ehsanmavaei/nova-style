import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { LOCALE_COOKIE, type ShopLocale } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { resolveLocaleFromRequest } from "@/lib/i18n/resolve-locale";
import { publicRequestOrigin } from "@/lib/http/public-origin";

export const runtime = "nodejs";

/**
 * Node resolver for unprefixed storefront URLs when Edge middleware cannot read Prisma.
 * Resolution: cookie → customer preferredLocale → StoreSettings.defaultLocale (60s cache).
 */
export const GET = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const url = new URL(req.url);
  const rawPath = url.searchParams.get("path") ?? "/";
  const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

  const locale: ShopLocale = await resolveLocaleFromRequest(req);
  const localized = localizeStorefrontPath(path, locale);

  const target = new URL(localized, publicRequestOrigin(req));
  for (const [key, value] of url.searchParams) {
    if (key === "path") {
      continue;
    }
    target.searchParams.append(key, value);
  }

  const secure = process.env.NODE_ENV === "production";
  const res = NextResponse.redirect(target, 308);
  res.cookies.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  res.headers.set("x-shop-locale", locale);
  return res;
});