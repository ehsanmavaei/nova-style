import { expect, test } from "@playwright/test";

const phone = `0919${String(Date.now()).slice(-7)}`;
const otp = process.env.E2E_OTP_CODE ?? "246810";

test.describe("customer checkout 375px", () => {
  test("otp, cart, coupon, address, shipping, order", async ({ page }) => {
    test.setTimeout(180_000);

    await page.goto("/fa/checkout");
    await page.getByPlaceholder("09").first().fill(phone);
    await page.getByRole("button", { name: "ارسال کد" }).click();
    await page.getByLabel("کد ۶ رقمی").fill(otp);
    await page.getByRole("button", { name: "تایید" }).click();
    await expect(page.getByText("دفترچه آدرس")).toBeVisible({ timeout: 20_000 });

    const summary = await page.request.get("/api/storefront/products/shomiz-sade-kremi/summary");
    expect(summary.ok()).toBeTruthy();
    const body = (await summary.json()) as {
      variants: { id: string; sku: string; available: number; allowBackorder: boolean }[];
    };
    const variant =
      body.variants.find((v) => v.available > 0 || v.allowBackorder) ?? body.variants[0];
    expect(variant).toBeTruthy();
    const add = await page.request.post("/api/cart/items", {
      data: { variantId: variant!.id, quantity: 1 },
    });
    expect(add.ok()).toBeTruthy();
    const coupon = await page.request.post("/api/cart/coupon", { data: { code: "NOVA10" } });
    expect(coupon.ok()).toBeTruthy();
    await page.reload();
    await expect(page.getByText("NOVA10")).toBeVisible({ timeout: 15_000 });

    const provRes = await page.request.get("/api/geo/provinces");
    const provBody = (await provRes.json()) as { items: { id: string; name: string }[] };
    const tehranProv = provBody.items.find((p) => p.name === "تهران")!;
    const cityRes = await page.request.get(
      `/api/geo/cities?provinceId=${encodeURIComponent(tehranProv.id)}`,
    );
    const cityBody = (await cityRes.json()) as { items: { id: string; name: string }[] };
    const tehranCity = cityBody.items.find((c) => c.name === "تهران") ?? cityBody.items[0]!;
    await page.getByRole("button", { name: "افزودن آدرس" }).click();
    await page.getByPlaceholder("عنوان آدرس").fill("خانه");
    await page.getByPlaceholder("نام گیرنده").fill("کاربر تست");
    await page.getByPlaceholder("شماره موبایل").fill(phone);
    await page.locator("select").nth(0).selectOption(tehranProv.id);
    await page.waitForTimeout(400);
    await page.locator("select").nth(1).selectOption(tehranCity.id);
    await page.getByPlaceholder("نشانی کامل").fill("خیابان تست ۱");
    await page.getByRole("button", { name: "ذخیره" }).click();
    await expect(page.locator("main").getByText("خانه", { exact: true }).first()).toBeVisible({
      timeout: 15_000,
    });
    const continueBtn = page.getByRole("button", { name: "ادامه" });
    await expect(continueBtn).toBeEnabled({ timeout: 15_000 });
    await continueBtn.click();
    await expect(page.getByText("پست پیشتاز")).toBeVisible({ timeout: 20_000 });
    await continueBtn.click();
    await page.route("**/api/payments/start", async (route) => {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "e2e_skip_external_pay" }),
      });
    });
    await page.getByRole("button", { name: "ثبت سفارش و پرداخت" }).click();
    await expect(page).toHaveURL(/\/(fa|en)\/checkout\/success/, { timeout: 60_000 });
  });
});
