import { expect, test } from "@playwright/test";
import { adminLogin, ensureStoreDefaultLocaleFa, setStoreLocaleMode } from "./helpers/store-locale";

const ADMIN_LISTS = [
  { path: "/admin/categories", missingEn: "?missingEn=1" },
  { path: "/admin/brands", missingEn: "?missingEn=1" },
  { path: "/admin/pages", missingEn: "?missingEn=1" },
  { path: "/admin/faq", missingEn: "?missingEn=1" },
  { path: "/admin/banners", missingEn: "?missingEn=1" },
] as const;

async function assertNoMissingEnUi(page: import("@playwright/test").Page): Promise<void> {
  await expect(page.getByText(/missing english|فاقد انگلیسی/i)).toHaveCount(0);
  await expect(page.locator('input[name="missingEn"]')).toHaveCount(0);
}

async function assertNoEnStatusColumn(page: import("@playwright/test").Page): Promise<void> {
  await expect(page.getByRole("columnheader", { name: /english|انگلیسی/i })).toHaveCount(0);
}

for (const mode of ["FA_ONLY", "EN_ONLY"] as const) {
  test.describe(`Phase 11 admin lists (${mode})`, () => {
    test.afterAll(async ({ request }) => {
      await ensureStoreDefaultLocaleFa(request);
    });

    test.beforeAll(async ({ request }) => {
      await setStoreLocaleMode(request, mode);
    });

    for (const { path, missingEn } of ADMIN_LISTS) {
      test(`${path} hides missing-EN UI and EN column (${missingEn} ignored)`, async ({ browser, request }) => {
        await adminLogin(request);
        const storage = await request.storageState();
        const ctx = await browser.newContext({ storageState: storage });
        const page = await ctx.newPage();
        await page.goto(`${path}${missingEn}`, { waitUntil: "networkidle" });
        await assertNoMissingEnUi(page);
        await assertNoEnStatusColumn(page);
        await ctx.close();
      });
    }
  });
}