import { describe, expect, it } from "vitest";
import { englishProductSearchHaystacks, matchesEnglishProductQuery } from "@/lib/search/english-haystack";

describe("english product search haystack (pre-Phase-6)", () => {
  it("matches slug tokens for EN queries", () => {
    const stacks = englishProductSearchHaystacks("شومیز کتان کرم", "shomiz-linen-krem");
    expect(stacks.some((s) => s.includes("linen"))).toBe(true);
    expect(matchesEnglishProductQuery("linen", "شومیز کتان کرم", "shomiz-linen-krem")).toBe(true);
  });

  it("matches Latin segments in the stored name", () => {
    expect(matchesEnglishProductQuery("cotton", "پیراهن Cotton mix", "shirt-mix")).toBe(true);
  });
});