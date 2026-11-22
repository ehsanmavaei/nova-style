import { describe, expect, it } from "vitest";
import { rankSearchSuggestions, type SearchSuggestion } from "@/server/search/suggest";

const items: SearchSuggestion[] = [
  { slug: "a", name: "پیراهن مردانه", normalizedName: "پیراهن مردانه" },
  { slug: "b", name: "شال کلاسیک", normalizedName: "شال کلاسیک" },
  { slug: "c", name: "کفش پیراهنی", normalizedName: "کفش پیراهنی" },
];

describe("search suggest ranking", () => {
  it("prefers prefix matches", () => {
    const ranked = rankSearchSuggestions("پیر", items, "fa");
    expect(ranked[0]?.slug).toBe("a");
    expect(ranked.map((r) => r.slug)).toContain("c");
  });

  it("returns empty for short query", () => {
    expect(rankSearchSuggestions("پ", items, "fa")).toEqual([]);
  });
});
