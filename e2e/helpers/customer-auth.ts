import { expect, type Page } from "@playwright/test";

const OTP = process.env.E2E_OTP_CODE ?? "246810";

export async function loginCustomerViaApi(
  page: Page,
  phone: string,
  locale: "fa" | "en" = "fa",
): Promise<void> {
  const localeHeaders = { "x-shop-locale": locale };

  const requestOtp = await page.request.post("/api/auth/otp/request", {
    data: { phone },
    headers: localeHeaders,
  });
  expect(requestOtp.ok(), "otp request").toBeTruthy();

  const verify = await page.request.post("/api/auth/otp/verify", {
    data: { phone, code: OTP },
    headers: localeHeaders,
  });
  expect(verify.ok(), "otp verify").toBeTruthy();

  if (locale === "en") {
    const setLoc = await page.request.post("/api/locale", { data: { locale: "en" }, headers: localeHeaders });
    expect(setLoc.ok(), "set preferred locale en").toBeTruthy();
    await page.context().addCookies([
      {
        name: "NEXT_LOCALE",
        value: "en",
        url: "http://127.0.0.1:3000",
      },
    ]);
  }
}

/** Opens checkout after establishing a session cookie via API (avoids flaky OTP UI timing). */
export async function openLoggedInCheckout(page: Page, phone: string, locale: "fa" | "en" = "fa"): Promise<void> {
  await loginCustomerViaApi(page, phone, locale);
  await page.goto(`/${locale}/checkout`, { waitUntil: "domcontentloaded" });
  const addressHeading =
    locale === "en" ? page.getByText(/address book/i) : page.getByText("دفترچه آدرس");
  await expect(addressHeading).toBeVisible({ timeout: 25_000 });
}