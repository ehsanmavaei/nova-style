import { expect, test } from "@playwright/test";
import { pickAdminInStockVariantId } from "./helpers/catalog";
import { ensureStoreDefaultLocaleFa } from "./helpers/store-locale";

const ADMIN_PHONE = process.env.ADMIN_PHONE ?? "09120000000";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";
const LOCALE_COOKIE = "NEXT_LOCALE";
const PERSIAN = /[\u0600-\u06FF]/;

/** All primary sidebar destinations (permission-gated; seed admin has full access). */
const ADMIN_PAGES = [
  "/admin/dashboard",
  "/admin/products",
  "/admin/categories",
  "/admin/brands",
  "/admin/attributes",
  "/admin/products/import",
  "/admin/orders",
  "/admin/payments",
  "/admin/returns",
  "/admin/inventory",
  "/admin/inventory/log",
  "/admin/reviews",
  "/admin/questions",
  "/admin/banners",
  "/admin/menus",
  "/admin/homepage",
  "/admin/reports",
  "/admin/activity",
  "/admin/staff",
  "/admin/webhooks",
  "/admin/settings/theme",
  "/admin/settings/localization",
  "/admin/orders/manual",
] as const;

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

async function assertChromeNoPersian(page: import("@playwright/test").Page, path: string) {
  await expect(page.getByRole("banner").getByRole("heading", { level: 1 }), path).toBeVisible();
  await expect(page.getByRole("banner").getByRole("heading", { level: 1 }), path).not.toHaveText(PERSIAN);
  const switcher = page.getByTestId("language-switcher");
  const aria = await switcher.getAttribute("aria-label");
  if (aria) expect(aria).not.toMatch(PERSIAN);
  // UI chrome only (exclude DB-backed titles/body copy until Phase 5 content translation).
  const uiChrome = page.locator(
    "main h1, main th, main button, main label, nav a, aside a",
  );
  const texts = await uiChrome.allInnerTexts();
  for (const text of texts) {
    expect(text.trim(), `${path} Persian in UI chrome: ${text.slice(0, 80)}`).not.toMatch(PERSIAN);
  }
  const labeled = page.locator("main [aria-label], banner [aria-label]");
  const count = await labeled.count();
  for (let i = 0; i < Math.min(count, 40); i++) {
    const label = await labeled.nth(i).getAttribute("aria-label");
    if (label) expect(label).not.toMatch(PERSIAN);
  }
}

test.use({ viewport: { width: 768, height: 1024 }, isMobile: false, hasTouch: false });

test.describe("admin panel locale Phase 4", () => {
  test.afterEach(async ({ request }) => {
    await request.post("/api/admin/locale", { data: { locale: "fa" } }).catch(() => undefined);
    await ensureStoreDefaultLocaleFa(request);
  });

  test("FA admin: rtl on every sidebar page", async ({ page }) => {
    await adminLogin(page);
    await setAdminLocale(page, "fa");
    for (const path of ADMIN_PAGES) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    }
  });

  test("EN admin: ltr and no Persian in UI on every sidebar page", async ({ page }) => {
    await adminLogin(page);
    await setAdminLocale(page, "en");
    for (const path of ADMIN_PAGES) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("banner").getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page, `URL for ${path}`).toHaveURL(new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      await expect(page.getByRole("heading", { name: /server error/i }), `server error on ${path}`).toHaveCount(0);
      await expect(page.locator("html"), `dir on ${path}`).toHaveAttribute("dir", "ltr");
      await expect(page.locator("html"), `lang on ${path}`).toHaveAttribute("lang", "en");
      await assertChromeNoPersian(page, path);
    }
    const variantId = await pickAdminInStockVariantId(page.request);
    await page.request.post("/api/admin/orders", {
      data: {
        phone: `0914${String(Date.now()).slice(-7)}`,
        recipientName: "E2E admin locale",
        addressLine: "Test 1",
        provinceName: "تهران",
        cityName: "تهران",
        shippingTotal: 50_000,
        lines: [{ variantId, quantity: 1 }],
      },
    });
    const firstOrder = page.locator("table tbody tr a[href^='/admin/orders/']").first();
    await page.goto("/admin/orders", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("banner").getByRole("heading", { level: 1 })).toBeVisible();
    if (await firstOrder.count()) {
      await firstOrder.click();
      await expect(page).toHaveURL(/\/admin\/orders\/[0-9a-f-]{36}/i, { timeout: 20_000 });
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await assertChromeNoPersian(page, "/admin/orders/[id]");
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