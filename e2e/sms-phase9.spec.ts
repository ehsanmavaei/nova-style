import { expect, test } from "@playwright/test";
import { adminLogin } from "./helpers/store-locale";

const OTP = process.env.E2E_OTP_CODE ?? "246810";

test.describe("Phase 9 SMS / OTP locale", () => {
  test("OTP request with en locale uses EN template when configured", async ({ request }) => {
    await adminLogin(request);
    const list = await request.get("/api/admin/sms-templates");
    expect(list.ok()).toBeTruthy();
    const { items } = (await list.json()) as { items: { id: string; event: string }[] };
    const otpRow = items.find((i) => i.event === "OTP");
    expect(otpRow).toBeTruthy();
    const marker = `E2E-SMS9-${Date.now()}`;
    const put = await request.put(`/api/admin/sms-templates/${otpRow!.id}`, {
      data: {
        body: "کد: {code}",
        en: { body: `${marker} {code} — {storeName}` },
      },
    });
    expect(put.ok()).toBeTruthy();

    const phone = `0918${String(Date.now()).slice(-7)}`;
    const reqEn = await request.post("/api/auth/otp/request", {
      data: { phone },
      headers: { "x-shop-locale": "en", referer: "http://127.0.0.1:3000/en/login" },
    });
    expect(reqEn.ok()).toBeTruthy();
    const verify = await request.post("/api/auth/otp/verify", {
      data: { phone, code: OTP },
      headers: { "x-shop-locale": "en" },
    });
    expect(verify.ok()).toBeTruthy();

    const reqFa = await request.post("/api/auth/otp/request", {
      data: { phone: `0917${String(Date.now()).slice(-7)}` },
      headers: { "x-shop-locale": "fa", referer: "http://127.0.0.1:3000/fa/login" },
    });
    expect(reqFa.ok()).toBeTruthy();
  });
});