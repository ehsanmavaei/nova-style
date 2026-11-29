import { describe, expect, it } from "vitest";
import { mergeLocalizedField } from "@/server/content/merge-field";
import { resolveStorefrontSlug } from "@/server/content/storefront-slug";

describe("content merge-field", () => {
  it("falls back per field from EN to FA", () => {
    expect(mergeLocalizedField("en", "نام فارسی", "English name")).toBe("English name");
    expect(mergeLocalizedField("en", "نام فارسی", "")).toBe("نام فارسی");
    expect(mergeLocalizedField("en", "نام فارسی", null)).toBe("نام فارسی");
  });

  it("uses FA translation row on fa locale", () => {
    expect(mergeLocalizedField("fa", "نام فارسی", "نام فارسی")).toBe("نام فارسی");
  });
});

describe("storefront slug", () => {
  it("prefers locale slug when set", () => {
    expect(resolveStorefrontSlug("shared", "en", "english-slug")).toBe("english-slug");
    expect(resolveStorefrontSlug("shared", "en", null)).toBe("shared");
    expect(resolveStorefrontSlug("shared", "fa", "english-slug")).toBe("shared");
  });
});