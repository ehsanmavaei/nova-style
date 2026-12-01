import { cookies, headers } from "next/headers";
import { ShopLocale as PrismaShopLocale } from "@prisma/client";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isShopLocale, type ShopLocale } from "@/i18n/config";
import { clampLocaleForMode } from "@/lib/i18n/clamp-locale";
import { getLocaleModeSnapshot } from "@/server/settings/locale-mode";
import { prisma } from "@/server/db/prisma";
import { readCookieFromHeader } from "@/lib/auth/parse-request-cookies";
import { CUSTOMER_SESSION_COOKIE } from "@/server/auth/constants";
import { findValidSession } from "@/server/auth/session";
import { getCustomerSessionToken } from "@/server/auth/session-cookie";

function fromPrismaLocale(value: PrismaShopLocale | null | undefined): ShopLocale | null {
  if (value === PrismaShopLocale.fa || value === PrismaShopLocale.en) {
    return value;
  }
  return null;
}

export function localeFromCookieHeader(cookieHeader: string | null | undefined): ShopLocale | null {
  if (!cookieHeader) {
    return null;
  }
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [rawName, ...rest] = part.trim().split("=");
    if (rawName?.trim() === LOCALE_COOKIE) {
      const value = decodeURIComponent(rest.join("=") ?? "");
      if (isShopLocale(value)) {
        return value;
      }
    }
  }
  return null;
}

let cachedDefaultLocale: { at: number; locale: ShopLocale } | null = null;
const DEFAULT_TTL_MS = 60_000;

export async function getStoreDefaultLocale(): Promise<ShopLocale> {
  const now = Date.now();
  if (cachedDefaultLocale && now - cachedDefaultLocale.at < DEFAULT_TTL_MS) {
    return cachedDefaultLocale.locale;
  }
  try {
    const row = await prisma.storeSettings.findUnique({
      where: { id: 1 },
      select: { defaultLocale: true },
    });
    const locale = fromPrismaLocale(row?.defaultLocale) ?? DEFAULT_LOCALE;
    cachedDefaultLocale = { at: now, locale };
    return locale;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function clearStoreDefaultLocaleCache(): void {
  cachedDefaultLocale = null;
}

async function clampForStoreMode(locale: ShopLocale): Promise<ShopLocale> {
  const { mode, defaultLocale } = await getLocaleModeSnapshot();
  return clampLocaleForMode(locale, mode, defaultLocale);
}

async function getCustomerPreferredLocale(): Promise<ShopLocale | null> {
  const token = await getCustomerSessionToken();
  if (!token) {
    return null;
  }
  const session = await findValidSession(token);
  if (!session) {
    return null;
  }
  const customer = await prisma.customer.findUnique({
    where: { id: session.subjectId },
    select: { preferredLocale: true },
  });
  return fromPrismaLocale(customer?.preferredLocale);
}

/** URL (via middleware header) -> cookie -> customer preference -> store default. */
export async function resolveLocale(): Promise<ShopLocale> {
  try {
    const h = await headers();
    const headerLocale = h.get("x-shop-locale");
    if (isShopLocale(headerLocale)) {
      return clampForStoreMode(headerLocale);
    }

    const jar = await cookies();
    const fromCookie = jar.get(LOCALE_COOKIE)?.value;
    if (isShopLocale(fromCookie)) {
      return clampForStoreMode(fromCookie);
    }

    const preferred = await getCustomerPreferredLocale();
    if (preferred) {
      return clampForStoreMode(preferred);
    }
  } catch {
    const { primaryLocale } = await getLocaleModeSnapshot().catch(() => ({
      primaryLocale: DEFAULT_LOCALE as ShopLocale,
    }));
    return primaryLocale;
  }

  const base = await getStoreDefaultLocale();
  return clampForStoreMode(base);
}

async function getCustomerPreferredFromCookieHeader(
  cookieHeader: string | null | undefined,
): Promise<ShopLocale | null> {
  const token = readCookieFromHeader(cookieHeader, CUSTOMER_SESSION_COOKIE);
  if (!token) {
    return null;
  }
  const session = await findValidSession(token);
  if (!session) {
    return null;
  }
  const customer = await prisma.customer.findUnique({
    where: { id: session.subjectId },
    select: { preferredLocale: true },
  });
  return fromPrismaLocale(customer?.preferredLocale);
}

export function localeFromReferer(referer: string | null | undefined): ShopLocale | null {
  if (!referer) {
    return null;
  }
  try {
    const path = new URL(referer).pathname;
    const m = path.match(/^\/(fa|en)(\/|$)/);
    const seg = m?.[1];
    return isShopLocale(seg) ? seg : null;
  } catch {
    return null;
  }
}

/** x-shop-locale → storefront Referer path → cookie → customer → store default. */
export async function resolveLocaleFromRequest(request: Request): Promise<ShopLocale> {
  const { primaryLocale: primary, mode, defaultLocale } = await getLocaleModeSnapshot();
  const headerLocale = request.headers.get("x-shop-locale");
  if (isShopLocale(headerLocale)) {
    return clampLocaleForMode(headerLocale, mode, defaultLocale);
  }
  const fromReferer = localeFromReferer(request.headers.get("referer"));
  if (fromReferer) {
    return clampLocaleForMode(fromReferer, mode, defaultLocale);
  }
  const cookieHeader = request.headers.get("cookie");
  const fromCookie = localeFromCookieHeader(cookieHeader);
  if (fromCookie) {
    return clampLocaleForMode(fromCookie, mode, defaultLocale);
  }
  const preferred = await getCustomerPreferredFromCookieHeader(cookieHeader);
  if (preferred) {
    return clampLocaleForMode(preferred, mode, defaultLocale);
  }
  const base = await getStoreDefaultLocale();
  return clampLocaleForMode(base, mode, defaultLocale) || primary;
}

export async function resolveCheckoutLocaleForCustomer(customerId: string): Promise<ShopLocale> {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { preferredLocale: true },
  });
  const fromCustomer = fromPrismaLocale(customer?.preferredLocale);
  if (fromCustomer) {
    return clampForStoreMode(fromCustomer);
  }
  const base = await getStoreDefaultLocale();
  return clampForStoreMode(base);
}