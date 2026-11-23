import { expect, type APIRequestContext } from "@playwright/test";

const ADMIN_PHONE = process.env.ADMIN_PHONE ?? "09120000000";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";

export async function adminLogin(request: APIRequestContext): Promise<void> {
  const res = await request.post("/api/admin/auth/login", {
    data: { phone: ADMIN_PHONE, password: ADMIN_PASSWORD },
  });
  expect(res.ok()).toBeTruthy();
}

/** Restores shop default locale after tests that mutate `StoreSettings.defaultLocale`. */
export async function ensureStoreDefaultLocaleFa(request: APIRequestContext): Promise<void> {
  await adminLogin(request);
  const put = await request.put("/api/admin/settings/localization", {
    data: { defaultLocale: "fa" },
  });
  expect(put.ok()).toBeTruthy();
}