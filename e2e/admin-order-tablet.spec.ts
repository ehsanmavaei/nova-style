import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { pickAdminInStockVariantId } from "./helpers/catalog";

function envFromDotenv(key: string): string | undefined {
  const file = path.join(process.cwd(), ".env");
  if (!existsSync(file)) return process.env[key];
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && m[1] === key) return m[2]?.replace(/^"|"$/g, "");
  }
  return process.env[key];
}

const ADMIN_PHONE = process.env.ADMIN_PHONE ?? envFromDotenv("ADMIN_PHONE") ?? "09120000000";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? envFromDotenv("ADMIN_PASSWORD") ?? "ChangeMe123!";

test.use({ viewport: { width: 768, height: 1024 }, isMobile: false, hasTouch: false });

test("admin changes order status at tablet width", async ({ page }) => {
  const login = await page.request.post("/api/admin/auth/login", {
    data: { phone: ADMIN_PHONE, password: ADMIN_PASSWORD },
  });
  expect(login.ok()).toBeTruthy();
  await page.request.post("/api/admin/locale", { data: { locale: "fa" } });
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/admin\/dashboard/);

  const variantId = await pickAdminInStockVariantId(page.request);

  const createRes = await page.request.post("/api/admin/orders", {
    data: {
      phone: "09125551234",
      recipientName: "تست ادمین",
      addressLine: "خیابان تست ۱۲",
      provinceName: "تهران",
      cityName: "تهران",
      shippingTotal: 50_000,
      lines: [{ variantId: variantId!, quantity: 1 }],
    },
  });
  expect(createRes.ok()).toBeTruthy();
  const created = (await createRes.json()) as { order: { orderId: string; orderNumber: string } };
  const orderId = created.order.orderId;
  expect(orderId).toBeTruthy();

  const detailRes = await page.request.get(`/api/admin/orders/${orderId}`);
  expect(detailRes.ok()).toBeTruthy();
  const detail = (await detailRes.json()) as { item: { status: string } };
  expect(detail.item.status).toBe("PROCESSING");

  await page.goto(`/admin/orders/${orderId}`);
  await expect(page).toHaveURL(/\/admin\/orders\/[a-f0-9-]+/);
  const statusSelect = page.getByLabel(/^(وضعیت|Status)$/i);
  await expect(statusSelect).toBeVisible({ timeout: 15_000 });
  await expect(statusSelect).toHaveValue("PROCESSING", { timeout: 15_000 });
  const next = "SHIPPED";
  await statusSelect.selectOption(next);
  const [postStatusRes] = await Promise.all([
    page.waitForResponse(
      (r) => r.url().includes("/status") && r.request().method() === "POST",
      { timeout: 20_000 },
    ),
    page.getByRole("button", { name: /^(ثبت وضعیت|Save status)$/i }).click(),
  ]);
  expect(postStatusRes.ok()).toBeTruthy();
  await expect(statusSelect).toHaveValue(next, { timeout: 20_000 });
});