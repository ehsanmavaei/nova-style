import { expect, test } from "@playwright/test";
import { STARTER_PRIMARY_SLUG } from "./helpers/catalog";
import { adminLogin, ensureStoreDefaultLocaleFa, setStoreLocaleMode } from "./helpers/store-locale";

const PRODUCT = STARTER_PRIMARY_SLUG;

test.describe("Phase 11 single-locale mode", () => {
  test.afterAll(async ({ request }) => {
    await ensureStoreDefaultLocaleFa(request);
  });

  test("FA_ONLY: /en redirects, no language switcher, sitemap has only fa", async ({ browser, request }) => {
    await setStoreLocaleMode(request, "FA_ONLY");
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(`/en/p/${PRODUCT}`, { waitUntil: "networkidle" });
    await expect(page).toHaveURL(new RegExp(`/fa/p/${PRODUCT}`), { timeout: 20_000 });
    await expect(page.getByTestId("language-switcher")).toHaveCount(0);
    const sm = await page.request.get("/sitemap.xml");
    expect(sm.ok()).toBeTruthy();
    const xml = await sm.text();
    expect(xml).toContain("/fa/");
    expect(xml).not.toContain("/en/");
    await ctx.close();
  });

  test("EN_ONLY: /fa redirects, POST /api/locale en rejected when disabled", async ({ browser, request }) => {
    await setStoreLocaleMode(request, "EN_ONLY");
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(`/fa/p/${PRODUCT}`, { waitUntil: "networkidle" });
    await expect(page).toHaveURL(new RegExp(`/en/p/${PRODUCT}`), { timeout: 20_000 });
    await expect(page.getByTestId("language-switcher")).toHaveCount(0);
    const res = await page.request.post("/api/locale", { data: { locale: "fa" } });
    expect(res.status()).toBe(400);
    await ctx.close();
  });

  test("admin FA_ONLY: product form has no EN tab and no admin switcher", async ({ browser, request }) => {
    await setStoreLocaleMode(request, "FA_ONLY");
    await adminLogin(request);
    const storage = await request.storageState();
    const ctx = await browser.newContext({ storageState: storage });
    const page = await ctx.newPage();
    await page.goto("/admin/dashboard", { waitUntil: "networkidle" });
    await expect(page.getByTestId("language-switcher")).toHaveCount(0);
    await page.goto("/admin/products/new", { waitUntil: "networkidle" });
    await expect(page.getByRole("tab", { name: /english|انگلیسی/i })).toHaveCount(0);
    await ctx.close();
  });

  test("mode transition BOTH -> FA_ONLY -> BOTH keeps content", async ({ request }) => {
    await adminLogin(request);
    await setStoreLocaleMode(request, "BOTH", "fa");
    const p = await request.get(`/en/p/${PRODUCT}`);
    expect(p.ok()).toBeTruthy();
    await setStoreLocaleMode(request, "FA_ONLY");
    const blocked = await request.get(`/en/p/${PRODUCT}`, { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(blocked.status());
    await setStoreLocaleMode(request, "BOTH", "fa");
    const again = await request.get(`/en/p/${PRODUCT}`);
    expect(again.ok()).toBeTruthy();
  });
});