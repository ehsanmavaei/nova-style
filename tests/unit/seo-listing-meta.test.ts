import { describe, expect, it } from "vitest";
import { categoryListingSeoPolicy, searchSeoPolicy } from "@/lib/seo/listing-meta";

describe("searchSeoPolicy", () => {
  it("canonicalizes bare search and noindexes paginated browse", () => {
    expect(searchSeoPolicy({})).toEqual({ canonicalPath: "/search", noindex: false });
    expect(searchSeoPolicy({ page: "2" })).toEqual({ canonicalPath: "/search", noindex: true });
    expect(searchSeoPolicy({ category: "women" })).toEqual({ canonicalPath: "/search", noindex: true });
  });

  it("keeps query canonical and noindexes page>1", () => {
    expect(searchSeoPolicy({ q: "linen" })).toEqual({
      canonicalPath: "/search?q=linen",
      noindex: false,
    });
    expect(searchSeoPolicy({ q: "linen", page: "2" })).toEqual({
      canonicalPath: "/search?q=linen",
      noindex: true,
    });
  });
});

describe("categoryListingSeoPolicy", () => {
  it("noindexes filter combinations", () => {
    expect(categoryListingSeoPolicy({})).toEqual({ canonicalPath: "", noindex: false });
    expect(categoryListingSeoPolicy({ page: "2" })).toEqual({ canonicalPath: "", noindex: true });
    expect(categoryListingSeoPolicy({ brand: "nova" })).toEqual({ canonicalPath: "", noindex: true });
  });
});