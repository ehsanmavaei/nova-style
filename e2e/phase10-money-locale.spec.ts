import { expect, test } from "@playwright/test";
import { LOCALE_COOKIE } from "../src/i18n/config";
import { openLoggedInCheckout } from "./helpers/customer-auth";
import { pickPurchasableVariantId } from "./helpers/catalog";

test.describe("Phase 10 money path locale", () => {
  test("language switch mid-checkout keeps cart", async ({ page }) => {
    const phone = `0916${String(Date.now()).slice(-7)}`;
    await openLoggedInCheckout(page, phone, "fa");
    const variantId = await pickPurchasableVariantId(page.request);
    await page.request.post("/api/cart/items", { data: { variantId, quantity: 1 } });

    await page.goto("/en/cart", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const cookie = await page.context().cookies();
    expect(cookie.some((c) => c.name === LOCALE_COOKIE && c.value === "en")).toBeTruthy();

    const cartRes = await page.request.get("/api/cart");
    expect(cartRes.ok()).toBeTruthy();
    const cart = (await cartRes.json()) as { items?: unknown[] };
    expect((cart.items ?? []).length).toBeGreaterThanOrEqual(1);
  });
});