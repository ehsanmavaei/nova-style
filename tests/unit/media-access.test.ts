import { describe, expect, it } from "vitest";
import { normalizeMediaKeyFromPath } from "@/lib/media-access";

describe("media key prefixes", () => {
  it("allows starter catalog keys", () => {
    expect(normalizeMediaKeyFromPath(["starter", "products", "shomiz-linen-krem", "0", "md.webp"])).toBe(
      "starter/products/shomiz-linen-krem/0/md.webp",
    );
    expect(normalizeMediaKeyFromPath(["starter", "categories", "lebas-zanane", "md.webp"])).toBe(
      "starter/categories/lebas-zanane/md.webp",
    );
    expect(normalizeMediaKeyFromPath(["starter", "brands", "banu-garment", "md.webp"])).toBe(
      "starter/brands/banu-garment/md.webp",
    );
    expect(normalizeMediaKeyFromPath(["starter", "banners", "banner-summer-women", "lg.webp"])).toBe(
      "starter/banners/banner-summer-women/lg.webp",
    );
  });

  it("still rejects path traversal and unknown prefixes", () => {
    expect(normalizeMediaKeyFromPath(["starter", "..", "products", "x.webp"])).toBeNull();
    expect(normalizeMediaKeyFromPath(["starter", "products", "..", "secret.webp"])).toBeNull();
    expect(normalizeMediaKeyFromPath(["starter\\products\\x.webp"])).toBeNull();
    expect(normalizeMediaKeyFromPath(["private", "x.webp"])).toBeNull();
  });
});
