import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 812 } });

test.describe("checkout result pages 375px", () => {
  test("success paid and failed retry", async ({ page }) => {
    await page.goto("/fa/checkout/success?number=4052000001&paid=1");
    await expect(page.getByRole("heading", { name: /سفارش ثبت شد/i })).toBeVisible();
    await expect(page.getByText("4052000001")).toBeVisible();
    await page.goto("/fa/checkout/success?number=4052000002&orderId=00000000-0000-4000-8000-000000000099&paid=0");
    await expect(page.getByRole("heading", { name: /پرداخت ناموفق|سفارش ثبت شد/i })).toBeVisible();
    await expect(page.getByRole("button", { name: "پرداخت مجدد" })).toBeVisible();
  });
});
