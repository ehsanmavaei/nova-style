import { describe, expect, it } from "vitest";
import { filterProductsForHomeCarousel, hasHomeCarouselProducts } from "@/lib/homepage/carousel-products";

describe("carousel-products", () => {
  const p = (keyMd: string | null) => ({ images: [{ keyMd }] });

  it("keeps only products with image keys", () => {
    expect(filterProductsForHomeCarousel([p(null), p("a"), p(""), p("b")])).toHaveLength(2);
  });

  it("requires at least four products for carousel", () => {
    expect(hasHomeCarouselProducts([p("1"), p("2"), p("3")])).toBe(false);
    expect(hasHomeCarouselProducts([p("1"), p("2"), p("3"), p("4")])).toBe(true);
  });
});