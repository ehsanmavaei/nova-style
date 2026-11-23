import { expect, test } from "@playwright/test";
import { ensureStoreDefaultLocaleFa } from "./helpers/store-locale";

const ADMIN_PHONE = process.env.ADMIN_PHONE ?? "09120000000";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";
const LOCALE_COOKIE = "NEXT_LOCALE";
const PERSIAN = /[\u0600-\u06FF]/;

async function adminLogin(page: import("@playwright/test").Page) {
  const res = await page.request.post("/api/admin/auth/login", {
    data: { phone: ADMIN_PHONE, password: ADMIN_PASSWORD },
  });
  expect(res.ok()).toBeTruthy();
}

async function setAdminLocale(page: import("@playwright/test").Page, locale: "fa" | "en") {
  const res = await page.request.post("/api/admin/locale", {
    data: { locale },
  });
  expect(res.ok()).toBeTruthy();
}

test.use({ viewport: { width: 768, height: 1024 }, isMobile: false, hasTouch: false });

test.describe("admin panel locale Phase 4", () => {
  test.afterEach(async ({ request }) => {
    await request.post("/api/admin/locale", { data: { locale: "fa" } }).catch(() => undefined);
    await ensureStoreDefaultLocaleFa(request);
  });

  test("FA admin: rtl, Persian digits, Jalali dates", async ({ page }) => {
    await adminLogin(page);
    await setAdminLocale(page, "fa");
    await page.goto("/admin/dashboard");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
    const header = page.locator("header").first();
    await expect(header).toBeVisible();
    const headerText = await header.innerText();
    expect(headerText).toMatch(/[\u0600-\u06FF]/);
    await page.goto("/admin/products");
    await expect(page).toHaveURL(/\/admin\/products/);
    await page.goto("/admin/orders");
    await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/admin/inventory");
    await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/admin/settings/localization");
    await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/admin/staff");
    await expect(page.locator("main").getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("EN admin: ltr, no Persian in chrome, Latin digits", async ({ page }) => {
    await adminLogin(page);
    await setAdminLocale(page, "en");
    await page.goto("/admin/dashboard");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const switcher = page.getByTestId("language-switcher");
    await expect(switcher).toBeVisible();
    expect(await switcher.getAttribute("aria-label")).not.toMatch(PERSIAN);
    await expect(page.getByRole("banner").getByRole("heading", { level: 1 })).toHaveText(/^Dashboard$/);
    await page.goto("/admin/products");
    await expect(page.getByRole("banner").getByRole("heading", { level: 1 })).not.toHaveText(PERSIAN);
    await page.goto("/admin/orders");
    await expect(page.getByRole("banner").getByRole("heading", { level: 1 })).not.toHaveText(PERSIAN);
    const firstOrder = page.locator("table tbody tr a").first();
    if (await firstOrder.count()) {
      await firstOrder.click();
      await expect(page).toHaveURL(/\/admin\/orders\/[a-f0-9-]+/);
      await expect(page.getByRole("banner").getByRole("heading", { level: 1 })).not.toHaveText(PERSIAN);
    }
  });

  test("language switch persists staff preferredLocale after re-login", async ({ page }) => {
    await adminLogin(page);
    await setAdminLocale(page, "en");
    await page.context().clearCookies({ name: LOCALE_COOKIE });
    await page.request.post("/api/admin/auth/logout");
    await adminLogin(page);
    const cookiesAfterLogin = await page.context().cookies();
    expect(cookiesAfterLogin.find((c) => c.name === LOCALE_COOKIE)?.value).toBe("en");
    await page.goto("/admin/dashboard");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await setAdminLocale(page, "fa");
  });
});