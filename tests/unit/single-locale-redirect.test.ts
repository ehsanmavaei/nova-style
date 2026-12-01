import { describe, expect, it } from "vitest";
import { clampLocaleForMode } from "@/lib/i18n/clamp-locale";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { stripLocalePrefix } from "@/lib/i18n/storefront-path";

describe("single-locale redirect paths", () => {
  it("maps disabled locale prefix to enabled locale path", () => {
    const incoming = "/en/p/test";
    const { pathname } = stripLocalePrefix(incoming);
    const target = localizeStorefrontPath(pathname, "fa");
    expect(target).toBe("/fa/p/test");
  });

  it("clamps cookie locale when store is FA_ONLY", () => {
    expect(clampLocaleForMode("en", "FA_ONLY", "fa")).toBe("fa");
    expect(clampLocaleForMode("fa", "FA_ONLY", "fa")).toBe("fa");
  });
});