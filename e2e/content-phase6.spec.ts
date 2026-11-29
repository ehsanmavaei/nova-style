import { expect, test } from "@playwright/test";
import { ensureStoreDefaultLocaleFa } from "./helpers/store-locale";

const PERSIAN = /[\u0600-\u06FF]/;

test.describe("Phase 6 DB content locale", () => {
  test.afterEach(async ({ request }) => {
    await ensureStoreDefaultLocaleFa(request);
  });

  test("published product shows FA on /fa and EN or FA fallback on /en", async ({ page, request }) => {
    const login = await request.post("/api/admin/auth/login", {
      data: { phone: process.env.ADMIN_PHONE ?? "09120000000", password: process.env.ADMIN_PASSWORD ?? "ChangeMe123!" },
    });
    expect(login.ok()).toBeTruthy();

    const listRes = await request.get("/api/admin/products");
    expect(listRes.ok()).toBeTruthy();
    const body = (await listRes.json()) as { items?: Array<{ slug: string }> };
    const slug = body.items?.[0]?.slug;
    if (!slug) {
      test.skip();
      return;
    }

    await page.goto(`/fa/p/${slug}`);
    await expect(page.locator("h1")).toBeVisible();
    const faTitle = (await page.locator("h1").innerText()).trim();
    expect(faTitle).toMatch(PERSIAN);

    await page.goto(`/en/p/${slug}`);
    await expect(page.locator("h1")).toBeVisible();
    const enTitle = (await page.locator("h1").innerText()).trim();
    expect(enTitle.length).toBeGreaterThan(0);
  });
});