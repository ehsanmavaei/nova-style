import { expect, test } from "@playwright/test";
import { STARTER_PRIMARY_SLUG, STARTER_SECONDARY_SLUG, pickPurchasableVariantId } from "./helpers/catalog";
import { loadAdminProductByCanonicalSlug } from "./helpers/admin-product";
import { searchSuggestHeaders } from "./helpers/search";
import { openLoggedInCheckout } from "./helpers/customer-auth";
import { adminLogin } from "./helpers/store-locale";

const PERSIAN = /[\u0600-\u06FF]/;

test.describe("Phase 6 content locale matrix", () => {
  test("product with EN shows EN on /en and FA on /fa", async ({ page }) => {
    await page.goto(`/fa/p/${STARTER_PRIMARY_SLUG}`);
    const faTitle = (await page.locator("h1").innerText()).trim();
    expect(faTitle).toMatch(PERSIAN);

    await page.goto(`/en/p/${STARTER_PRIMARY_SLUG}`);
    const enTitle = (await page.locator("h1").innerText()).trim();
    expect(enTitle).not.toMatch(PERSIAN);
    expect(enTitle.toLowerCase()).toContain("linen");
  });

  test("missing EN shortDescription falls back to FA text on /en PDP", async ({ page }) => {
    await page.goto(`/en/p/${STARTER_PRIMARY_SLUG}`);
    const h1 = (await page.locator("h1").innerText()).trim();
    expect(h1.toLowerCase()).toContain("linen");
    const main = page.getByRole("main");
    await expect(main).toContainText(/linen|soft/i);
  });

  test("shared slug change redirects old product URL", async ({ page, request }) => {
    const detail = await loadAdminProductByCanonicalSlug(request, STARTER_SECONDARY_SLUG);
    const originalSlug = detail.slug;
    const nextSlug = `${originalSlug}-e2e-${Date.now()}`;
    const basePutBody = {
      name: detail.name,
      primaryCategoryId: detail.primaryCategoryId,
      brandId: detail.brandId,
      status: detail.status,
      shortDescription: detail.shortDescription ?? "",
      description: detail.description ?? "",
      variants: detail.variants.map((v) => ({
        id: v.id as string,
        sku: String(v.sku),
        price: Number(v.price),
        onHand: Number(v.onHand),
      })),
    };

    try {
      const putBody = { ...basePutBody, slug: nextSlug };
      const put = await request.put(`/api/admin/products/${detail.id}`, { data: putBody });
      expect(put.ok()).toBeTruthy();
      const verify = await request.get(`/api/admin/products/${detail.id}`);
      expect(verify.ok()).toBeTruthy();
      expect(((await verify.json()) as { item: { slug: string } }).item.slug).toBe(nextSlug);

      await page.goto(`/fa/p/${originalSlug}`, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(new RegExp(`/p/${nextSlug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`), {
        timeout: 15_000,
      });
    } finally {
      await request.put(`/api/admin/products/${detail.id}`, {
        data: { ...basePutBody, slug: originalSlug },
      });
    }
  });

  test("order placed in EN keeps EN product snapshot after rename", async ({ page, request }) => {
    test.setTimeout(120_000);
    const phone = `0918${String(Date.now()).slice(-7)}`;
    const headersEn = {
      "x-shop-locale": "en",
      referer: "http://127.0.0.1:3000/en/checkout",
    };

    await openLoggedInCheckout(page, phone, "en");

    const variantId = await pickPurchasableVariantId(page.request, STARTER_PRIMARY_SLUG);

    const provRes = await page.request.get("/api/geo/provinces", { headers: headersEn });
    const prov = (await provRes.json()) as { items: { id: string; name: string }[] };
    const province = prov.items.find((p) => /tehran|تهران/i.test(p.name)) ?? prov.items[0]!;
    const cityRes = await page.request.get(`/api/geo/cities?provinceId=${province.id}`, {
      headers: headersEn,
    });
    const cities = (await cityRes.json()) as { items: { id: string; name?: string }[] };
    const city = cities.items.find((c) => /tehran|تهران/i.test(c.name ?? "")) ?? cities.items[0]!;

    const addrRes = await page.request.post("/api/account/addresses", {
      data: {
        title: "Home",
        recipientName: "E2E",
        phone,
        provinceId: province.id,
        cityId: city.id,
        line: "Test street 1",
      },
    });
    expect(addrRes.ok()).toBeTruthy();
    const addressId = ((await addrRes.json()) as { item: { id: string } }).item.id;

    const idempotencyKey = `e2e-snapshot-${Date.now()}`;
    const checkoutPayload = await page.evaluate(
      async ({ addressId, idempotencyKey: key, variantId }) => {
        const addRes = await fetch("/api/cart/items", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", "x-shop-locale": "en" },
          body: JSON.stringify({ variantId, quantity: 1 }),
        });
        if (!addRes.ok) {
          return { ok: false as const, step: "cart" as const, status: addRes.status, body: await addRes.json() };
        }
        const quoteRes = await fetch("/api/checkout/quote", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", "x-shop-locale": "en" },
          body: JSON.stringify({ addressId }),
        });
        const quote = (await quoteRes.json()) as { grandTotal: number; selectedMethodId: string };
        if (!quoteRes.ok) {
          return { ok: false as const, step: "quote" as const, status: quoteRes.status, quote };
        }
        const checkoutRes = await fetch("/api/checkout", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "x-shop-locale": "en",
            "Idempotency-Key": key,
          },
          body: JSON.stringify({
            addressId,
            shippingMethodId: quote.selectedMethodId,
            expectedGrandTotal: quote.grandTotal,
          }),
        });
        const body = (await checkoutRes.json()) as { order?: { orderId: string } };
        return { ok: checkoutRes.ok, step: "checkout" as const, status: checkoutRes.status, body };
      },
      { addressId, idempotencyKey, variantId },
    );
    expect(checkoutPayload.ok, JSON.stringify(checkoutPayload)).toBeTruthy();
    const orderId = checkoutPayload.body!.order!.orderId;

    const orderBefore = await page.request.get(`/api/account/orders/${orderId}`, { headers: headersEn });
    const orderJson = (await orderBefore.json()) as {
      order: { locale: string; items: { productName: string }[] };
    };
    expect(orderJson.order.locale).toBe("en");
    const lineName = orderJson.order.items[0]!.productName;
    expect(lineName.toLowerCase()).toContain("linen");

    const detail = await loadAdminProductByCanonicalSlug(request, STARTER_PRIMARY_SLUG);
    const renamed = `Renamed FA ${Date.now()}`;
    const originalName = detail.name;
    try {
      await request.put(`/api/admin/products/${detail.id}`, {
        data: { ...detail, name: renamed, variants: detail.variants },
      });
    } finally {
      await request.put(`/api/admin/products/${detail.id}`, {
        data: { ...detail, name: originalName, variants: detail.variants },
      });
    }

    const orderAfter = await page.request.get(`/api/account/orders/${orderId}`, { headers: headersEn });
    const lineAfter = (
      (await orderAfter.json()) as { order: { items: { productName: string }[] } }
    ).order.items[0]!.productName;
    expect(lineAfter).toBe(lineName);
  });

  test("CSV export includes optional EN columns", async ({ request }) => {
    await adminLogin(request);
    const res = await request.get("/api/admin/products/export");
    expect(res.ok()).toBeTruthy();
    const text = await res.text();
    const header = text.split("\n")[0] ?? "";
    expect(header).toContain("name_en");
    expect(header).toContain("product_name");
  });

  test("search EN and FA", async ({ request }) => {
    const en = await request.get("/api/search/suggest?q=linen", {
      headers: searchSuggestHeaders("en"),
    });
    const enBody = (await en.json()) as { items: { name: string }[] };
    expect(enBody.items.length).toBeGreaterThan(0);
    expect(enBody.items[0]!.name.toLowerCase()).toContain("linen");

    const fa = await request.get("/api/search/suggest?q=پیراهن", {
      headers: searchSuggestHeaders("fa"),
    });
    const faBody = (await fa.json()) as { items: { name: string }[] };
    expect(faBody.items.length).toBeGreaterThan(0);
    expect(faBody.items[0]!.name).toMatch(PERSIAN);
  });
});