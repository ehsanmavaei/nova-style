import { expect, test } from "@playwright/test";

const PRODUCT_SLUG = "shomiz-linen-krem";

async function clickLanguageSwitch(page: import("@playwright/test").Page) {
  const switcher = page.getByTestId("language-switcher");
  await switcher.waitFor({ state: "visible" });
  await switcher.click();
}

test.describe("storefront locale URLs", () => {
  test("unprefixed product redirects to prefixed URL", async ({ page }) => {
    await page.goto(`/p/${PRODUCT_SLUG}`, { waitUntil: "networkidle" });
    await expect(page).toHaveURL(new RegExp(`/(fa|en)/p/${PRODUCT_SLUG}`), { timeout: 15_000 });
  });

  test("en home uses English document attributes", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("language switch on home", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/en");
    await clickLanguageSwitch(page);
    await expect(page).toHaveURL(/\/fa\/?$/, { timeout: 15_000 });
    await clickLanguageSwitch(page);
    await expect(page).toHaveURL(/\/en\/?$/, { timeout: 15_000 });
  });

  test("language switch on product page", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`/en/p/${PRODUCT_SLUG}`);
    await clickLanguageSwitch(page);
    await expect(page).toHaveURL(new RegExp(`/fa/p/${PRODUCT_SLUG}`), { timeout: 15_000 });
    await page.waitForLoadState("networkidle");
    const switcher = page.getByTestId("language-switcher");
    await expect(switcher).toBeEnabled({ timeout: 15_000 });
    await switcher.click();
    await expect(page).toHaveURL(new RegExp(`/en/p/${PRODUCT_SLUG}`), { timeout: 15_000 });
  });

  test("language switch on cart", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/en/cart");
    await clickLanguageSwitch(page);
    await expect(page).toHaveURL(/\/fa\/cart/, { timeout: 15_000 });
  });

  test("ui-kit stays unprefixed", async ({ page }) => {
    const res = await page.goto("/ui-kit");
    expect(res?.ok()).toBeTruthy();
    await expect(page).toHaveURL(/\/ui-kit/);
  });

  test("admin loads without locale prefix", async ({ page }) => {
    const res = await page.goto("/admin/login");
    expect(res?.ok()).toBeTruthy();
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});