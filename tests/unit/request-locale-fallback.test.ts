import { describe, expect, it } from "vitest";
import { localeFromRequestHints } from "@/lib/i18n/request-locale";

describe("English URL locale fallback", () => {
  it("keeps English when next-intl requestLocale is missing", () => {
    expect(localeFromRequestHints({ pathname: "/en", headerLocale: null })).toBe("en");
    expect(localeFromRequestHints({ pathname: "/en/cart", headerLocale: "fa" })).toBe("en");
    expect(localeFromRequestHints({ requestLocale: "fa", pathname: "/en/p/shirt" })).toBe("en");
  });

  it("keeps Farsi when the URL locale is Farsi", () => {
    expect(localeFromRequestHints({ pathname: "/fa", headerLocale: "en" })).toBe("fa");
    expect(localeFromRequestHints({ pathname: "/fa/cart" })).toBe("fa");
  });

  it("returns null when no locale hint is present", () => {
    expect(localeFromRequestHints({ pathname: "/admin/login" })).toBeNull();
  });
});
