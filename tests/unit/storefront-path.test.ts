import { describe, expect, it } from "vitest";
import {
  isUnprefixedStorefrontPath,
  localizeStorefrontPath,
  stripLocalePrefix,
} from "@/lib/i18n/storefront-path";

describe("storefront-path", () => {
  it("localizes unprefixed paths", () => {
    expect(localizeStorefrontPath("/cart", "en")).toBe("/en/cart");
    expect(localizeStorefrontPath("/p/foo", "fa")).toBe("/fa/p/foo");
    expect(localizeStorefrontPath("/", "en")).toBe("/en");
  });

  it("replaces locale when path already has a locale prefix", () => {
    expect(localizeStorefrontPath("/fa", "en")).toBe("/en");
    expect(localizeStorefrontPath("/en/cart", "fa")).toBe("/fa/cart");
    expect(localizeStorefrontPath("/fa/p/foo", "en")).toBe("/en/p/foo");
    expect(localizeStorefrontPath("/en/search?sort=sale&q=shirt", "fa")).toBe(
      "/fa/search?sort=sale&q=shirt",
    );
  });

  it("leaves admin and api unprefixed", () => {
    expect(localizeStorefrontPath("/admin/login", "en")).toBe("/admin/login");
    expect(localizeStorefrontPath("/api/cart", "fa")).toBe("/api/cart");
  });

  it("strips locale prefix", () => {
    expect(stripLocalePrefix("/fa/p/x")).toEqual({ locale: "fa", pathname: "/p/x" });
    expect(stripLocalePrefix("/en")).toEqual({ locale: "en", pathname: "/" });
  });

  it("detects legacy unprefixed storefront paths", () => {
    expect(isUnprefixedStorefrontPath("/p/x")).toBe(true);
    expect(isUnprefixedStorefrontPath("/fa/p/x")).toBe(false);
    expect(isUnprefixedStorefrontPath("/admin/x")).toBe(false);
    expect(isUnprefixedStorefrontPath("/ui-kit")).toBe(false);
  });
});