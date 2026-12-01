import { expect, type APIRequestContext } from "@playwright/test";
import type { LocaleMode } from "@/lib/i18n/locale-mode";
import type { ShopLocale } from "@/i18n/config";

const ADMIN_PHONE = process.env.ADMIN_PHONE ?? "09120000000";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";

export async function adminLogin(request: APIRequestContext): Promise<void> {
  const res = await request.post("/api/admin/auth/login", {
    data: { phone: ADMIN_PHONE, password: ADMIN_PASSWORD },
  });
  expect(res.ok()).toBeTruthy();
}

export async function setStoreLocaleMode(
  request: APIRequestContext,
  localeMode: LocaleMode,
  defaultLocale?: ShopLocale,
): Promise<void> {
  await adminLogin(request);
  const body: { localeMode: LocaleMode; defaultLocale?: ShopLocale } = { localeMode };
  if (localeMode === "BOTH") {
    body.defaultLocale = defaultLocale ?? "fa";
  }
  const put = await request.put("/api/admin/settings/localization", { data: body });
  expect(put.ok()).toBeTruthy();
}

/** Restores bilingual FA-default store settings after locale tests. */
export async function ensureStoreDefaultLocaleFa(request: APIRequestContext): Promise<void> {
  await setStoreLocaleMode(request, "BOTH", "fa");
}