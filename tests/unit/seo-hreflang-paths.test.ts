import { describe, expect, it } from "vitest";
import { buildEntityHrefLanguages } from "@/lib/seo/page-metadata";
import { storefrontEntityPath } from "@/server/seo/locale-slug-paths";

describe("locale slug paths", () => {
  it("uses EN slug only on /en", () => {
    const tr = [{ locale: "en", slug: "linen-blouse" }];
    expect(storefrontEntityPath("product", "shomiz-krem", tr, "fa")).toBe("/p/shomiz-krem");
    expect(storefrontEntityPath("product", "shomiz-krem", tr, "en")).toBe("/p/linen-blouse");
  });

  it("builds absolute hreflang map", () => {
    process.env.APP_URL = "http://test.local";
    const map = buildEntityHrefLanguages({
      fa: "/p/a",
      en: "/p/b",
    });
    expect(map.fa).toBe("http://test.local/fa/p/a");
    expect(map.en).toBe("http://test.local/en/p/b");
    expect(map["x-default"]).toBe(map.fa);
  });
});