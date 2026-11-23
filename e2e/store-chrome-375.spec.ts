import { expect, test } from "@playwright/test";
import { pickPurchasableVariantId, STARTER_SECONDARY_SLUG } from "./helpers/catalog";

test.describe("store chrome 375px", () => {
  test("slide-in mobile menu opens and closes", async ({ page }) => {
    await page.goto("/fa");
    await page.getByTestId("mobile-menu-toggle").click();
    const panel = page.getByTestId("mobile-menu-panel");
    await expect(panel).toBeVisible({ timeout: 15_000 });
    await expect(panel.getByRole("button", { name: "بستن" })).toBeVisible();
    await panel.getByRole("button", { name: "بستن" }).click();
    await expect(panel).toBeHidden({ timeout: 10_000 });
  });

  test("cart drawer opens with line items", async ({ page }) => {
    const variantId = await pickPurchasableVariantId(page.request, STARTER_SECONDARY_SLUG);
    const add = await page.request.post("/api/cart/items", {
      data: { variantId, quantity: 1 },
    });
    expect(add.ok()).toBeTruthy();
    await page.goto("/fa");
    await page.getByTestId("cart-drawer-trigger").last().click();
    await expect(page.getByTestId("cart-drawer")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("cart-drawer").getByRole("listitem").first()).toBeVisible({
      timeout: 10_000,
    });
    await page.getByTestId("cart-drawer").getByRole("button", { name: "بستن" }).click();
    await expect(page.getByTestId("cart-drawer")).toHaveCount(0, { timeout: 10_000 });
  });
});