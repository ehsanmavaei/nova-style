import { LocaleMode as PrismaLocaleMode, ShopLocale as PrismaShopLocale } from "@prisma/client";
import { DEFAULT_LOCALE, isShopLocale, type ShopLocale } from "@/i18n/config";
import {
  type LocaleMode,
  contentPrimaryLocale,
  enabledLocales,
  isLocaleEnabledInMode,
  isSingleLocaleMode,
  primaryLocaleForMode,
} from "@/lib/i18n/locale-mode";
import { prisma } from "@/server/db/prisma";
import { clearStoreDefaultLocaleCache } from "@/lib/i18n/resolve-locale";

function fromPrismaLocale(value: PrismaShopLocale | null | undefined): ShopLocale {
  if (value === PrismaShopLocale.en) return "en";
  if (value === PrismaShopLocale.fa) return "fa";
  return DEFAULT_LOCALE;
}

function fromPrismaMode(value: PrismaLocaleMode | null | undefined): LocaleMode {
  if (value === PrismaLocaleMode.FA_ONLY) return "FA_ONLY";
  if (value === PrismaLocaleMode.EN_ONLY) return "EN_ONLY";
  return "BOTH";
}

function toPrismaMode(mode: LocaleMode): PrismaLocaleMode {
  if (mode === "FA_ONLY") return PrismaLocaleMode.FA_ONLY;
  if (mode === "EN_ONLY") return PrismaLocaleMode.EN_ONLY;
  return PrismaLocaleMode.BOTH;
}

type Snapshot = {
  mode: LocaleMode;
  defaultLocale: ShopLocale;
  primaryLocale: ShopLocale;
  enabled: readonly ShopLocale[];
  at: number;
};

let cached: Snapshot | null = null;
const TTL_MS = 60_000;

async function loadSnapshot(): Promise<Omit<Snapshot, "at">> {
  const row = await prisma.storeSettings.findUnique({
    where: { id: 1 },
    select: { localeMode: true, defaultLocale: true },
  });
  const mode = fromPrismaMode(row?.localeMode);
  const defaultLocale = fromPrismaLocale(row?.defaultLocale);
  const primaryLocale = primaryLocaleForMode(mode, defaultLocale);
  return { mode, defaultLocale, primaryLocale, enabled: enabledLocales(mode) };
}

export async function getLocaleModeSnapshot(): Promise<Snapshot> {
  const now = Date.now();
  if (cached && now - cached.at < TTL_MS) {
    return cached;
  }
  const loaded = await loadSnapshot();
  cached = { ...loaded, at: now };
  return cached;
}

export async function getLocaleMode(): Promise<LocaleMode> {
  return (await getLocaleModeSnapshot()).mode;
}

export async function enabledLocalesForStore(): Promise<readonly ShopLocale[]> {
  return (await getLocaleModeSnapshot()).enabled;
}

export async function primaryLocale(): Promise<ShopLocale> {
  return (await getLocaleModeSnapshot()).primaryLocale;
}

export async function getContentPrimaryLocale(): Promise<ShopLocale> {
  const { mode } = await getLocaleModeSnapshot();
  return contentPrimaryLocale(mode);
}

export async function isStoreLocaleEnabled(locale: ShopLocale): Promise<boolean> {
  const { mode } = await getLocaleModeSnapshot();
  return isLocaleEnabledInMode(mode, locale);
}

export async function isSingleLanguageStore(): Promise<boolean> {
  const { mode } = await getLocaleModeSnapshot();
  return isSingleLocaleMode(mode);
}

export function clearLocaleModeCache(): void {
  cached = null;
  clearStoreDefaultLocaleCache();
}

export function invalidateLocaleModeCaches(): void {
  clearLocaleModeCache();
}

export async function updateLocaleMode(
  localeMode: LocaleMode,
  defaultLocale: ShopLocale | undefined,
  staffId: string,
): Promise<void> {
  const before = await prisma.storeSettings.findUnique({ where: { id: 1 } });
  const data: { localeMode: PrismaLocaleMode; defaultLocale?: PrismaShopLocale } = {
    localeMode: toPrismaMode(localeMode),
  };
  if (defaultLocale && isShopLocale(defaultLocale)) {
    data.defaultLocale = defaultLocale === "en" ? PrismaShopLocale.en : PrismaShopLocale.fa;
  }
  await prisma.storeSettings.update({ where: { id: 1 }, data });
  invalidateLocaleModeCaches();

  const { revalidatePath } = await import("next/cache");
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/robots.txt");

  const { logActivity } = await import("@/server/activity/write");
  await logActivity({
    staffId,
    action: "update",
    entityType: "store_settings",
    entityId: "1",
    diff: {
      before: before ? { localeMode: before.localeMode, defaultLocale: before.defaultLocale } : null,
      after: { localeMode, defaultLocale: data.defaultLocale ?? before?.defaultLocale },
    },
  });
}