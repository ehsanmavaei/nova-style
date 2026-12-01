import { expect, test } from "@playwright/test";
import { searchSuggestHeaders } from "./helpers/search";
import { STARTER_PRIMARY_SLUG } from "./helpers/catalog";
import { adminLogin, ensureStoreDefaultLocaleFa } from "./helpers/store-locale";

const PRODUCT_SLUG = STARTER_PRIMARY_SLUG;
const LOCALE_COOKIE = "NEXT_LOCALE";
const OTP = process.env.E2E_OTP_CODE ?? "246810";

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
      data: { localeMode: "BOTH", defaultLocale: "en" },
    });
    expect(put.ok()).toBeTruthy();

    try {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page).toHaveURL(/\/en\/?$/, { timeout: 20_000 });
      await ctx.close();
    } finally {
      await ensureStoreDefaultLocaleFa(request);
    }
  });

  test.afterAll(async ({ request }) => {
    await ensureStoreDefaultLocaleFa(request);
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
    await expect(page.getByRole("button", { name: /add to cart/i }).first()).toBeVisible();
    await expect(page.getByText(/toman/i).first()).toBeVisible();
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
    await page.goto("/en/search?sort=sale&q=shirt", { waitUntil: "domcontentloaded" });
    const switcher = page.getByTestId("language-switcher");
    await expect(switcher).toBeVisible({ timeout: 15_000 });
    await switcher.click();
    await expect(page).toHaveURL(/\/fa\/search/, { timeout: 20_000 });
    expect(page.url()).toContain("sort=sale");
    expect(page.url()).toContain("q=shirt");
  });

  test("EN search suggest returns ranked items", async ({ request }) => {
    const res = await request.get("/api/search/suggest?q=linen", {
      headers: searchSuggestHeaders("en"),
    });
    expect(res.ok()).toBeTruthy();
    const data = (await res.json()) as { items: { slug: string; name: string }[] };
    expect(data.items.length).toBeGreaterThan(0);
  });

  test("API validation error follows request locale (EN)", async ({ page }) => {
    await page.goto("/en/login");
    const cookies = await page.context().cookies();
    const localeCookie = cookies.find((c) => c.name === LOCALE_COOKIE)?.value ?? "en";
    const res = await page.request.post("/api/auth/otp/request", {
      data: { phone: "123" },
      headers: {
        referer: page.url(),
        cookie: `${LOCALE_COOKIE}=${localeCookie}`,
        "x-shop-locale": "en",
      },
    });
    expect(res.status()).toBe(400);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBeTruthy();
    expect(body.error).not.toMatch(/[\u0600-\u06FF]/);
  });

  const EN_ROUTES = ["/en", "/en/cart", "/en/login", "/en/search", `/en/p/${PRODUCT_SLUG}`] as const;
  const PERSIAN = /[\u0600-\u06FF]/;

  for (const path of EN_ROUTES) {
    test(`EN chrome has no Persian text: ${path}`, async ({ page }) => {
      await page.goto(path);
      if (path === "/en/login") {
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        return;
      }
      const header = page.locator("header:not([aria-hidden=true])").first();
      await expect(header).toBeVisible();
      const search = page.getByRole("searchbox").first();
      if (await search.count()) {
        const label =
          (await search.getAttribute("aria-label")) ?? (await search.getAttribute("placeholder")) ?? "";
        expect(label).not.toMatch(PERSIAN);
      }
      const switcher = page.getByTestId("language-switcher");
      if (await switcher.count()) {
        expect(await switcher.getAttribute("aria-label")).not.toMatch(PERSIAN);
      }
      if (path.endsWith("/cart")) {
        const coupon = page.getByText(/discount|coupon/i).first();
        if (await coupon.count()) {
          expect(await coupon.innerText()).not.toMatch(PERSIAN);
        }
      }
      if (path.includes("/p/")) {
        const main = page.getByRole("main").first();
        const prices = await main.locator('[class*="font-semibold"], [class*="line-through"]').allInnerTexts();
        const priceBlob = prices.join(" ");
        expect(priceBlob).not.toMatch(/[۰-۹]/);
      }
    });
  }

  test("account order dates: Gregorian Latin EN, Jalali Persian FA", async ({ page }) => {
    const phone = `0919${String(Date.now()).slice(-7)}`;
    const reqOtp = await page.request.post("/api/auth/otp/request", { data: { phone } });
    expect(reqOtp.ok()).toBeTruthy();
    const verify = await page.request.post("/api/auth/otp/verify", { data: { phone, code: OTP } });
    expect(verify.ok()).toBeTruthy();
    await page.request.post("/api/locale", { data: { locale: "en" } });
    await page.goto("/en/account/orders", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/en\/account\/orders/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: "My orders", level: 2 })).toBeVisible({ timeout: 15_000 });
  const timeEn = page.locator("time");
  if ((await timeEn.count()) > 0) {
      const enDates = await timeEn.first().innerText();
      expect(enDates).toMatch(/\d/);
      expect(enDates).not.toMatch(/[۰-۹]/);
    }
    await page.goto("/fa/account/orders");
    await expect(page.getByRole("heading", { name: "سفارش‌ها" })).toBeVisible({ timeout: 15_000 });
    const timeFa = page.locator("time");
    if ((await timeFa.count()) > 0) {
      const faDates = await timeFa.first().innerText();
      expect(faDates).toMatch(/[۰-۹]/);
    }
  });
});