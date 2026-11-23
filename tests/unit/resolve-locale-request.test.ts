import { describe, expect, it } from "vitest";
import { resolveLocaleFromRequest, localeFromReferer } from "@/lib/i18n/resolve-locale";

describe("resolveLocaleFromRequest", () => {
  it("prefers x-shop-locale header", async () => {
    const req = new Request("http://localhost/api/auth/otp/request", {
      headers: { "x-shop-locale": "en" },
    });
    await expect(resolveLocaleFromRequest(req)).resolves.toBe("en");
  });

  it("uses referer path locale", () => {
    expect(localeFromReferer("http://localhost/en/login")).toBe("en");
  });
});