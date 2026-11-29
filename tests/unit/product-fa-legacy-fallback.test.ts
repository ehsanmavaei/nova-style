import { describe, expect, it } from "vitest";
import { groupProductTranslations, localizeProductText } from "@/server/content/product";

describe("product FA legacy fallback", () => {
  it("uses legacy base columns when FA translation row is missing", () => {
    const legacy = {
      name: "پیراهن قدیمی",
      shortDescription: "توضیح فارسی",
      description: null,
      seoTitle: null,
      seoDescription: null,
      normalizedName: "پیراهن قدیمی",
    };
    const grouped = groupProductTranslations([], "fa");
    const text = localizeProductText("old-shirt", "fa", grouped.get("missing-id"), legacy);
    expect(text.name).toBe("پیراهن قدیمی");
    expect(text.shortDescription).toBe("توضیح فارسی");
    expect(text.storefrontSlug).toBe("old-shirt");
  });

  it("still merges EN when FA comes from legacy and EN row exists", () => {
    const productId = "pid-1";
    const legacy = { name: "FA base", normalizedName: "FA base" };
    const rows = [
      {
        productId,
        locale: "en" as const,
        name: "English name",
        shortDescription: "EN short",
        description: null,
        seoTitle: null,
        seoDescription: null,
        normalizedName: "english name",
        slug: null,
      },
    ];
    const grouped = groupProductTranslations(rows, "en");
    const text = localizeProductText("shared-slug", "en", grouped.get(productId), legacy);
    expect(text.name).toBe("English name");
  });
});