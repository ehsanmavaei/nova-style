import { execSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const OUT = path.join(process.cwd(), "e2e", "screenshots", "pages");

const ROUTES: { name: string; path: string; auth?: boolean }[] = [
  { name: "listing", path: "/fa/c/tshirt" },
  { name: "product", path: "/fa/p/shomiz-linen-krem" },
  { name: "cart", path: "/fa/cart" },
  { name: "checkout", path: "/fa/checkout" },
  { name: "login", path: "/fa/login" },
  { name: "not-found", path: "/fa/__nova-missing-page__" },
  { name: "checkout-success", path: "/fa/checkout/success?number=NOVA-2400&paid=1" },
  { name: "checkout-failed", path: "/fa/checkout/success?number=NOVA-2400&paid=0" },
];

async function assertNoHorizontalScroll(page: import("@playwright/test").Page) {
  const overflow = await page.evaluate(() => {
    const el = document.documentElement;
    return el.scrollWidth - el.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(2);
}

async function captureSet(page: import("@playwright/test").Page, width: 375 | 1440) {
  for (const route of ROUTES) {
    await page.goto(route.path, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("load");
    await assertNoHorizontalScroll(page);
    await page.screenshot({ path: path.join(OUT, `${route.name}-${width}.png`), fullPage: true });
  }
  const phone = `0917${String(Date.now()).slice(-7)}`;
  const otp = process.env.E2E_OTP_CODE ?? "246810";
  await page.request.post("/api/auth/otp/request", { data: { phone } });
  await page.request.post("/api/auth/otp/verify", { data: { phone, code: otp } });
  await page.goto("/fa/account", { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("load");
  await assertNoHorizontalScroll(page);
  await page.screenshot({ path: path.join(OUT, `account-${width}.png`), fullPage: true });
}

test.describe("storefront pages visual", () => {
  test.beforeAll(() => {
    mkdirSync(OUT, { recursive: true });
  });
  test.describe.configure({ timeout: 240_000 });

  test.describe("375px", () => {
    test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    test("screenshots", async ({ page }) => {
      await captureSet(page, 375);
    });
  });

  test.describe("1440px", () => {
    test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });
    test("screenshots + contact sheet", async ({ page }) => {
      await captureSet(page, 1440);
      execSync("node scripts/nova-pages-contact-sheet.mjs", { cwd: process.cwd(), stdio: "inherit" });
      expect(existsSync(path.join(process.cwd(), "e2e", "screenshots", "compare", "pages-contact-sheet.png"))).toBeTruthy();
    });
  });
});
