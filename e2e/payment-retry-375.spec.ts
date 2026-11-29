import { expect, test } from "@playwright/test";
import { pickPurchasableVariantId, STARTER_SECONDARY_SLUG } from "./helpers/catalog";
import { openLoggedInCheckout } from "./helpers/customer-auth";

const phone = `0916${String(Date.now()).slice(-7)}`;

test("failed page retry starts payment when logged in", async ({ page }) => {
  test.setTimeout(120_000);

  await openLoggedInCheckout(page, phone, "fa");

  const variantId = await pickPurchasableVariantId(page.request, STARTER_SECONDARY_SLUG);
  const add = await page.request.post("/api/cart/items", { data: { variantId, quantity: 1 } });
  expect(add.ok()).toBeTruthy();

  const provRes = await page.request.get("/api/geo/provinces");
  const provBody = (await provRes.json()) as { items: { id: string; name: string }[] };
  const tehranProv = provBody.items.find((p) => p.name === "تهران") ?? provBody.items[0]!;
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
  const addressId = ((await addrRes.json()) as { item: { id: string } }).item.id;

  const quoteRes = await page.request.post("/api/checkout/quote", { data: { addressId } });
  const quote = (await quoteRes.json()) as { grandTotal: number; selectedMethodId: string };
  expect(quoteRes.ok()).toBeTruthy();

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

  await page.route("**/api/payments/start", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ paymentUrl: "https://sandbox.zarinpal.com/pg/StartPay/E2E-RETRY-LIVE" }),
    });
  });

  await page.goto(`/fa/checkout/success?paid=0&orderId=${orderId}&number=${orderNumber}`, {
    waitUntil: "domcontentloaded",
  });
  const retryBtn = page.getByTestId("checkout-retry-pay");
  await expect(retryBtn).toBeVisible({ timeout: 20_000 });
  await expect(retryBtn).toBeEnabled();
  await Promise.all([
    page.waitForURL(/StartPay\/E2E-RETRY-LIVE/, { timeout: 20_000 }),
    retryBtn.click(),
  ]);
});