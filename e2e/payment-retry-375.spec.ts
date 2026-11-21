import { expect, test } from "@playwright/test";

const phone = `0916${String(Date.now()).slice(-7)}`;
const otp = process.env.E2E_OTP_CODE ?? "246810";

test("failed page retry starts payment when logged in", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/fa/checkout");
  await page.getByPlaceholder("09").first().fill(phone);
  await page.getByRole("button", { name: "ارسال کد" }).click();
  await page.getByLabel("کد ۶ رقمی").fill(otp);
  await page.getByRole("button", { name: "تایید" }).click();
  await expect(page.getByText("دفترچه آدرس")).toBeVisible({ timeout: 20_000 });

  const summary = await page.request.get("/api/storefront/products/pirahan-astin-boland-mardane/summary");
  expect(summary.ok()).toBeTruthy();
  const body = (await summary.json()) as {
    variants: { id: string; available: number; allowBackorder: boolean }[];
  };
  const variant =
    body.variants.find((v) => v.available > 0 || v.allowBackorder) ?? body.variants[0];
  expect(variant).toBeTruthy();
  const add = await page.request.post("/api/cart/items", { data: { variantId: variant!.id, quantity: 1 } });
  expect(add.ok()).toBeTruthy();

  const provRes = await page.request.get("/api/geo/provinces");
  const provBody = (await provRes.json()) as { items: { id: string; name: string }[] };
  const tehranProv = provBody.items.find((p) => p.name === "تهران")!;
  const cityRes = await page.request.get(`/api/geo/cities?provinceId=${tehranProv.id}`);
  const cityBody = (await cityRes.json()) as { items: { id: string }[] };

  const addrRes = await page.request.post("/api/account/addresses", {
    data: {
      title: "خانه",
      recipientName: "تست",
      phone,
      provinceId: tehranProv.id,
      cityId: cityBody.items[0]!.id,
      line: "خیابان تست ۱",
    },
  });
  expect(addrRes.ok()).toBeTruthy();
  const addrJson = (await addrRes.json()) as { item?: { id: string } };
  const addressId = addrJson.item?.id;
  expect(addressId).toBeTruthy();

  const quoteRes = await page.request.post("/api/checkout/quote", {
    data: { addressId, shippingMethodId: undefined },
  });
  const quote = (await quoteRes.json()) as { grandTotal: number; selectedMethodId: string };
  expect(quoteRes.ok()).toBeTruthy();

  await page.route("**/api/payments/start", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ paymentUrl: "https://sandbox.zarinpal.com/pg/StartPay/E2E-RETRY-LIVE" }),
    });
  });

  const checkoutRes = await page.request.post("/api/checkout", {
    headers: { "Idempotency-Key": `e2e-retry-${Date.now()}` },
    data: {
      addressId,
      shippingMethodId: quote.selectedMethodId,
      expectedGrandTotal: quote.grandTotal,
    },
  });
  const checkoutJson = (await checkoutRes.json()) as { order?: { orderId: string; orderNumber: string } };
  expect(checkoutRes.ok()).toBeTruthy();
  const orderId = checkoutJson.order!.orderId;
  const orderNumber = checkoutJson.order!.orderNumber;

  await page.goto(`/fa/checkout/success?paid=0&orderId=${orderId}&number=${orderNumber}`);
  await page.getByRole("button", { name: "پرداخت مجدد" }).click();
  await expect(page).toHaveURL(/StartPay\/E2E-RETRY-LIVE/, { timeout: 15_000 });
});
