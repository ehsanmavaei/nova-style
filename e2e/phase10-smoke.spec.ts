import { expect, test } from "@playwright/test";
import { STARTER_PRIMARY_SLUG } from "./helpers/catalog";

const paths = ["/", `/p/${STARTER_PRIMARY_SLUG}`, "/search?q=shirt", "/cart", "/login"] as const;

for (const locale of ["fa", "en"] as const) {
  test.describe(`Phase 10 smoke (${locale})`, () => {
    for (const tail of paths) {
      test(`GET ${locale}${tail}`, async ({ page }) => {
        const res = await page.goto(`/${locale}${tail}`, { waitUntil: "domcontentloaded" });
        expect(res?.ok()).toBeTruthy();
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
      });
    }
  });
}

test("admin login and products list (EN UI)", async ({ page }) => {
  const login = await page.request.post("/api/admin/auth/login", {
    data: { phone: process.env.ADMIN_PHONE ?? "09120000000", password: process.env.ADMIN_PASSWORD ?? "ChangeMe123!" },
  });
  expect(login.ok()).toBeTruthy();
  const setLoc = await page.request.post("/api/admin/locale", { data: { locale: "en" } });
  expect(setLoc.ok()).toBeTruthy();
  await page.goto("/admin/products");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("main").getByRole("heading", { level: 1, name: "Products" })).toBeVisible();
});