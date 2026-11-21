import { expect, test } from "@playwright/test";

const PRODUCT_SLUG = "shomiz-sonia";

test.describe("storefront locale URLs", () => {
  test("unprefixed product redirects to prefixed URL", async ({ page }) => {
    const res = await page.goto(`/p/${PRODUCT_SLUG}`, { waitUntil: "commit" });
    expect(res?.status()).toBeLessThan(400);
    await expect(page).toHaveURL(new RegExp(`/(fa|en)/p/${PRODUCT_SLUG}`));
  });

  test("language switch on home, product, and cart", async ({ page }) => {
    await page.goto("/en");
    await expect(page).toHaveURL(/\/en\/?$/);
    await page.getByTestId("language-switcher").click();
    await expect(page).toHaveURL(/\/fa\/?$/);
    await page.getByTestId("language-switcher").click();
    await expect(page).toHaveURL(/\/en\/?$/);

    await page.goto(`/en/p/${PRODUCT_SLUG}`);
    await page.getByTestId("language-switcher").click();
    await expect(page).toHaveURL(new RegExp(`/fa/p/${PRODUCT_SLUG}`));
    await page.getByTestId("language-switcher").click();
    await expect(page).toHaveURL(new RegExp(`/en/p/${PRODUCT_SLUG}`));

    await page.goto("/en/cart");
    await page.getByTestId("language-switcher").click();
    await expect(page).toHaveURL(/\/fa\/cart/);
  });

  test("admin loads without locale prefix", async ({ page }) => {
    const res = await page.goto("/admin/login");
    expect(res?.ok()).toBeTruthy();
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});