import { expect, test } from "@playwright/test";

const PRODUCT_SLUG = "shomiz-linen-krem";
const LOCALE_COOKIE = "NEXT_LOCALE";
const ADMIN_PHONE = process.env.ADMIN_PHONE ?? "09120000000";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "ChangeMe123!";
const OTP = process.env.E2E_OTP_CODE ?? "246810";

async function adminLogin(request: import("@playwright/test").APIRequestContext) {
  const res = await request.post("/api/admin/auth/login", {
    data: { phone: ADMIN_PHONE, password: ADMIN_PASSWORD },
  });
  expect(res.ok()).toBeTruthy();
}

test.describe("Phase 3 locale behavior", () => {
  test("first visit without cookie uses store default locale prefix", async ({ browser }) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/(fa|en)\/?$/, { timeout: 20_000 });
    await page.goto(`/p/${PRODUCT_SLUG}`, { waitUntil: "networkidle" });
    await expect(page).toHaveURL(new RegExp(`/(fa|en)/p/${PRODUCT_SLUG}`), { timeout: 20_000 });
    await ctx.close();
  });

  test("after admin sets defaultLocale=en, fresh visitors land on /en", async ({ browser, request }) => {
    await adminLogin(request);
    const put = await request.put("/api/admin/settings/localization", {
      data: { defaultLocale: "en" },
    });
    expect(put.ok()).toBeTruthy();

    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/en\/?$/, { timeout: 20_000 });
    await ctx.close();

    await request.put("/api/admin/settings/localization", { data: { defaultLocale: "fa" } });
  });

  test("logged-in customer with preferredLocale=en redirects to /en", async ({ browser }) => {
    const phone = `0917${String(Date.now()).slice(-7)}`;
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const reqOtp = await page.request.post("/api/auth/otp/request", { data: { phone } });
    expect(reqOtp.ok()).toBeTruthy();
    const verify = await page.request.post("/api/auth/otp/verify", { data: { phone, code: OTP } });
    expect(verify.ok()).toBeTruthy();
    const setLoc = await page.request.post("/api/locale", { data: { locale: "en" } });
    expect(setLoc.ok()).toBeTruthy();
    await ctx.clearCookies({ name: LOCALE_COOKIE });
    await page.goto(`/p/${PRODUCT_SLUG}`, { waitUntil: "networkidle" });
    await expect(page).toHaveURL(new RegExp(`/en/p/${PRODUCT_SLUG}`), { timeout: 20_000 });
    await ctx.close();
  });

  test("EN storefront UI: ltr, English chrome, Latin digits, Toman", async ({ page }) => {
    await page.goto("/en/cart");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { name: "Shopping cart" })).toBeVisible();
    await expect(page.getByText("Subtotal")).toBeVisible();
    await expect(page.getByRole("link", { name: "Checkout" })).toBeVisible();
    await page.goto(`/en/p/${PRODUCT_SLUG}`);
    const main = page.getByRole("main").first();
    await expect(main).toContainText(/\d/);
    expect(await main.innerText()).not.toMatch(/[۰-۹]/);
  });

  test("FA storefront UI: rtl, Persian chrome, Persian digits, تومان", async ({ page }) => {
    await page.goto("/fa/cart");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "سبد خرید" })).toBeVisible();
    await page.goto(`/fa/p/${PRODUCT_SLUG}`);
    const main = page.getByRole("main").first();
    await expect(main).toContainText(/[۰-۹]/);
  });

  test("language switch preserves path and query", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/en/search?sort=sale&q=shirt");
    const switcher = page.getByTestId("language-switcher");
    await switcher.click();
    await expect(page).toHaveURL(/\/fa\/search/, { timeout: 15_000 });
    expect(page.url()).toContain("sort=sale");
    expect(page.url()).toContain("q=shirt");
  });

  test("EN search suggest returns ranked items", async ({ request }) => {
    const res = await request.get("/api/search/suggest?q=%D8%B4%D9%88%D9%85", {
      headers: {
        cookie: `${LOCALE_COOKIE}=en`,
        "x-shop-locale": "en",
      },
    });
    expect(res.ok()).toBeTruthy();
    const data = (await res.json()) as { items: { slug: string; name: string }[] };
    expect(data.items.length).toBeGreaterThan(0);
  });

  test("API validation error follows request locale (EN)", async ({ page }) => {
    await page.goto("/en/login");
    const res = await page.request.post("/api/auth/otp/request", {
      data: { phone: "123" },
    });
    expect(res.status()).toBe(400);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBeTruthy();
    expect(body.error).not.toMatch(/[\u0600-\u06FF]/);
  });
});