import { expect, test } from "@playwright/test";

const phone = `0918${String(Date.now()).slice(-7)}`;
const otp = process.env.E2E_OTP_CODE ?? "246810";

test("account shell at 375px after login", async ({ page }) => {
  const reqOtp = await page.request.post("/api/auth/otp/request", { data: { phone } });
  expect(reqOtp.ok()).toBeTruthy();
  const verify = await page.request.post("/api/auth/otp/verify", { data: { phone, code: otp } });
  expect(verify.ok()).toBeTruthy();
  await page.goto("/fa/account");
  await expect(page).toHaveURL(/\/(fa|en)\/account/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "حساب من" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "اطلاعات شخصی" })).toBeVisible();
});
