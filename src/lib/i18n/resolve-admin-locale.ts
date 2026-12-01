import "server-only";

import { cookies, headers } from "next/headers";
import { SessionSubject, ShopLocale as PrismaShopLocale } from "@prisma/client";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isShopLocale, type ShopLocale } from "@/i18n/config";
import { prisma } from "@/server/db/prisma";
import { localeFromCookieHeader } from "@/lib/i18n/resolve-locale";
import { readCookieFromHeader } from "@/lib/auth/parse-request-cookies";
import { STAFF_SESSION_COOKIE } from "@/server/auth/constants";
import { findValidSession } from "@/server/auth/session";
import { clampLocaleForMode } from "@/lib/i18n/clamp-locale";
import { getStoreDefaultLocale } from "@/lib/i18n/resolve-locale";
import { getLocaleModeSnapshot } from "@/server/settings/locale-mode";

function fromPrismaLocale(value: PrismaShopLocale | null | undefined): ShopLocale | null {
  if (value === PrismaShopLocale.fa || value === PrismaShopLocale.en) {
    return value;
  }
  return null;
}

async function staffPreferredLocale(staffId: string): Promise<ShopLocale | null> {
  const row = await prisma.staffUser.findUnique({
    where: { id: staffId },
    select: { preferredLocale: true },
  });
  return fromPrismaLocale(row?.preferredLocale);
}

async function staffPreferredFromCookieHeader(
  cookieHeader: string | null | undefined,
): Promise<ShopLocale | null> {
  const token = readCookieFromHeader(cookieHeader, STAFF_SESSION_COOKIE);
  if (!token) {
    return null;
  }
  const session = await findValidSession(token);
  if (!session || session.subjectType !== SessionSubject.STAFF) {
    return null;
  }
  return staffPreferredLocale(session.subjectId);
}

async function clampAdminLocale(locale: ShopLocale): Promise<ShopLocale> {
  const { mode, defaultLocale } = await getLocaleModeSnapshot();
  return clampLocaleForMode(locale, mode, defaultLocale);
}

/** Admin UI locale: cookie → staff preference → store default (no storefront URL / customer). */
export async function resolveAdminLocale(): Promise<ShopLocale> {
  try {
    const h = await headers();
    const headerLocale = h.get("x-shop-locale");
    if (isShopLocale(headerLocale)) {
      return clampAdminLocale(headerLocale);
    }

    const jar = await cookies();
    const fromCookie = jar.get(LOCALE_COOKIE)?.value;
    if (isShopLocale(fromCookie)) {
      return clampAdminLocale(fromCookie);
    }

    const { getStaffSessionToken } = await import("@/server/auth/session-cookie");
    const token = await getStaffSessionToken();
    if (token) {
      const session = await findValidSession(token);
      if (session?.subjectType === SessionSubject.STAFF) {
        const preferred = await staffPreferredLocale(session.subjectId);
        if (preferred) {
          return clampAdminLocale(preferred);
        }
      }
    }
  } catch {
    const { primaryLocale } = await getLocaleModeSnapshot().catch(() => ({
      primaryLocale: DEFAULT_LOCALE as ShopLocale,
    }));
    return primaryLocale;
  }

  const base = await getStoreDefaultLocale();
  return clampAdminLocale(base);
}

export async function resolveAdminLocaleFromRequest(request: Request): Promise<ShopLocale> {
  const { mode, defaultLocale, primaryLocale } = await getLocaleModeSnapshot();
  const clamp = (locale: ShopLocale) => clampLocaleForMode(locale, mode, defaultLocale);

  const headerLocale = request.headers.get("x-shop-locale");
  if (isShopLocale(headerLocale)) {
    return clamp(headerLocale);
  }
  const cookieHeader = request.headers.get("cookie");
  const fromCookie = localeFromCookieHeader(cookieHeader);
  if (fromCookie) {
    return clamp(fromCookie);
  }
  const preferred = await staffPreferredFromCookieHeader(cookieHeader);
  if (preferred) {
    return clamp(preferred);
  }
  const base = await getStoreDefaultLocale();
  return clamp(base) || primaryLocale;
}