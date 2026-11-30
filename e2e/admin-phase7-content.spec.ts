import { expect, test } from "@playwright/test";
import { adminLogin } from "./helpers/store-locale";

const PERSIAN = /[\u0600-\u06FF]/;

async function firstCategoryId(request: import("@playwright/test").APIRequestContext) {
  const res = await request.get("/api/admin/categories");
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as { items: { id: string }[] };
  expect(body.items.length).toBeGreaterThan(0);
  return body.items[0]!.id;
}

test.describe("Phase 7 admin bilingual content", () => {
  test("admin creates FA+EN product; storefront shows each locale; FA-only edit preserves EN", async ({
    page,
    request,
  }) => {
    await adminLogin(request);
    const categoryId = await firstCategoryId(request);
    const slug = `e2e-p7-prod-${Date.now()}`;
    const sku = `E2E-P7-${Date.now()}`;
    const create = await request.post("/api/admin/products", {
      data: {
        name: `محصول ${slug}`,
        slug,
        primaryCategoryId: categoryId,
        status: "PUBLISHED",
        shortDescription: "کوتاه",
        description: "بلند",
        en: {
          name: "Phase 7 E2E product",
          shortDescription: "Short EN",
          description: "Long EN",
        },
        variants: [{ sku, price: 120_000, onHand: 5 }],
      },
    });
    expect(create.ok()).toBeTruthy();
    const created = (await create.json()) as {
      item: { id: string; variants: { id: string; sku: string }[] };
    };

    try {
      await page.goto(`/fa/p/${slug}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toContainText(PERSIAN);
      await page.goto(`/en/p/${slug}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toHaveText("Phase 7 E2E product");

      const variant = created.item.variants[0]!;
      const put = await request.put(`/api/admin/products/${created.item.id}`, {
        data: {
          name: `محصول ویرایش ${slug}`,
          slug,
          primaryCategoryId: categoryId,
          status: "PUBLISHED",
          shortDescription: "کوتاه جدید",
          description: "بلند",
          variants: [{ id: variant.id, sku: variant.sku, price: 120_000, onHand: 5 }],
        },
      });
      expect(put.ok()).toBeTruthy();

      await page.goto(`/en/p/${slug}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toHaveText("Phase 7 E2E product");
    } finally {
      await request.delete(`/api/admin/products/${created.item.id}`);
    }
  });

  test("Page and FAQ CRUD via admin API", async ({ page, request }) => {
    await adminLogin(request);
    const suffix = Date.now();
    const pageRes = await request.post("/api/admin/pages", {
      data: {
        title: `صفحه ${suffix}`,
        body: "متن",
        slug: `e2e-page-${suffix}`,
        isPublished: true,
        en: { title: "E2E Page EN", body: "Body EN" },
      },
    });
    expect(pageRes.ok()).toBeTruthy();
    const cmsPage = (await pageRes.json()) as { item: { id: string; slug: string } };

    const faqRes = await request.post("/api/admin/faqs", {
      data: {
        question: `سوال ${suffix}`,
        answer: "جواب",
        sortOrder: 999,
        isPublished: true,
        en: { question: "E2E FAQ Q", answer: "E2E FAQ A" },
      },
    });
    expect(faqRes.ok()).toBeTruthy();
    const faq = (await faqRes.json()) as { item: { id: string } };

    try {
      await page.goto(`/en/page/${cmsPage.item.slug}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toHaveText("E2E Page EN");
      await page.goto("/en/faq", { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("main")).toContainText("E2E FAQ Q");
    } finally {
      await request.delete(`/api/admin/pages/${cmsPage.item.id}`);
      await request.delete(`/api/admin/faqs/${faq.item.id}`);
    }
  });

  test("store name EN shows on /en header", async ({ page, request }) => {
    await adminLogin(request);
    const seedFaStoreName = "فروشگاه نوا استایل | Nova Style";
    const get = await request.get("/api/admin/settings/store-content");
    expect(get.ok()).toBeTruthy();
    const before = (await get.json()) as {
      item: {
        storeName: string;
        address: string | null;
        defaultSeoTitle: string | null;
        defaultSeoDescription: string | null;
        maintenanceMessage: string | null;
      };
    };
    const enName = `E2E Style Shop ${Date.now()}`;
    const baseline = await request.put("/api/admin/settings/store-content", {
      data: {
        storeName: seedFaStoreName,
        address: before.item.address,
        defaultSeoTitle: before.item.defaultSeoTitle,
        defaultSeoDescription: before.item.defaultSeoDescription,
        maintenanceMessage: before.item.maintenanceMessage,
      },
    });
    expect(baseline.ok()).toBeTruthy();
    const put = await request.put("/api/admin/settings/store-content", {
      data: {
        storeName: seedFaStoreName,
        address: before.item.address,
        defaultSeoTitle: before.item.defaultSeoTitle,
        defaultSeoDescription: before.item.defaultSeoDescription,
        maintenanceMessage: before.item.maintenanceMessage,
        en: { storeName: enName },
      },
    });
    expect(put.ok()).toBeTruthy();

    try {
      await page.goto("/en", { waitUntil: "networkidle" });
      await expect(page).toHaveURL(/\/en/);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.getByRole("banner").getByText(enName)).toBeVisible({ timeout: 15_000 });
    } finally {
      await request.put("/api/admin/settings/store-content", {
        data: {
          storeName: before.item.storeName,
          address: before.item.address,
          defaultSeoTitle: before.item.defaultSeoTitle,
          defaultSeoDescription: before.item.defaultSeoDescription,
          maintenanceMessage: before.item.maintenanceMessage,
        },
      });
    }
  });

  test("products list missing-English filter", async ({ page, request }) => {
    await adminLogin(request);
    const categoryId = await firstCategoryId(request);
    const slug = `e2e-miss-en-${Date.now()}`;
    const faName = `فقط فارسی ${slug}`;
    const sku = `MISS-EN-${Date.now()}`;
    const create = await request.post("/api/admin/products", {
      data: {
        name: faName,
        slug,
        primaryCategoryId: categoryId,
        status: "PUBLISHED",
        variants: [{ sku, price: 50_000, onHand: 2 }],
      },
    });
    expect(create.ok()).toBeTruthy();
    const created = (await create.json()) as { item: { id: string } };

    try {
      await adminLogin(page.request);
      await page.goto("/admin/products?missingEn=1", { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("table")).toContainText(faName);
    } finally {
      await request.delete(`/api/admin/products/${created.item.id}`);
    }
  });
});