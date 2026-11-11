import { expect, test } from "@playwright/test";

test.describe("store chrome 375px", () => {
  test("slide-in mobile menu opens and closes", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "منو" }).click();
    const panel = page.locator(".fixed.inset-y-0.end-0");
    await expect(panel).toBeVisible({ timeout: 15_000 });
    await expect(panel.getByText("دسته‌بندی‌ها")).toBeVisible();
    await panel.getByRole("button", { name: "بستن" }).click();
    await expect(panel).toBeHidden({ timeout: 10_000 });
  });

  test("cart drawer opens with line items", async ({ page }) => {
    const summary = await page.request.get("/api/storefront/products/pirahan-astin-boland-mardane/summary");
    expect(summary.ok()).toBeTruthy();
    const body = (await summary.json()) as {
      variants: { id: string; available: number; allowBackorder: boolean }[];
    };
    const variant =
      body.variants.find((v) => v.available > 0 || v.allowBackorder) ?? body.variants[0];
    const variantId = variant?.id;
    expect(variantId).toBeTruthy();
    const add = await page.request.post("/api/cart/items", {
      data: { variantId, quantity: 1 },
    });
    expect(add.ok()).toBeTruthy();
    await page.goto("/");
    await page.getByRole("button", { name: "سبد خرید" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("پیراهن").first()).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: /بستن|close/i }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 10_000 });
  });
});
