import { describe, expect, it } from "vitest";
import { isFuzzySubstring } from "@/lib/search/fuzzy-match";

describe("fuzzy search", () => {
  it("matches with one typo", () => {
    expect(isFuzzySubstring("پيراهن", "پیراهن مردانه")).toBe(true);
  });

  it("rejects unrelated strings", () => {
    expect(isFuzzySubstring("کفش", "پیراهن مردانه")).toBe(false);
  });
});
