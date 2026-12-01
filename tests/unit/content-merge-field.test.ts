import { describe, expect, it } from "vitest";
import { mergeLocalizedField } from "@/server/content/merge-field";
import { mergedName } from "@/server/content/entity-merge";
import { resolveStorefrontSlug } from "@/server/content/storefront-slug";

describe("content merge-field", () => {
  const fa = "fa" as const;
  const en = "en" as const;

  it("falls back per field from EN to FA when primary is fa", () => {
    expect(mergeLocalizedField("en", fa, "نام فارسی", "English name")).toBe("English name");
    expect(mergeLocalizedField("en", fa, "نام فارسی", "")).toBe("نام فارسی");
    expect(mergeLocalizedField("en", fa, "نام فارسی", null)).toBe("نام فارسی");
  });

  it("uses primary locale row when EN_ONLY (primary en)", () => {
    expect(mergeLocalizedField("en", en, "English name", "English name")).toBe("English name");
    expect(mergeLocalizedField("en", en, "English name", "")).toBe("English name");
    expect(mergeLocalizedField("en", en, null, null, null, "Legacy name")).toBe("Legacy name");
  });

  it("uses FA translation row on fa locale", () => {
    expect(mergeLocalizedField("fa", fa, "نام فارسی", "نام فارسی")).toBe("نام فارسی");
  });
});

describe("mergedName", () => {
  it("does not throw in EN_ONLY when en row or legacy exists", () => {
    expect(
      mergedName("en", { primary: { name: "Shirt" } }, "product", undefined, "en"),
    ).toBe("Shirt");
    expect(mergedName("en", undefined, "product", "Legacy shirt", "en")).toBe("Legacy shirt");
  });
});

describe("storefront slug", () => {
  it("prefers locale slug when set", () => {
    expect(resolveStorefrontSlug("shared", "en", "english-slug")).toBe("english-slug");
    expect(resolveStorefrontSlug("shared", "en", null)).toBe("shared");
    expect(resolveStorefrontSlug("shared", "fa", "english-slug")).toBe("shared");
  });
});