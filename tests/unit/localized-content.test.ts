import { describe, expect, it } from "vitest";
import { enCompleteness, hasAnyLocalizedValue, trimLocalizedValue } from "@/lib/admin/localized-content";

describe("localized-content helpers", () => {
  it("trimLocalizedValue treats blank as null", () => {
    expect(trimLocalizedValue("")).toBeNull();
    expect(trimLocalizedValue("  ")).toBeNull();
    expect(trimLocalizedValue(" hi ")).toBe("hi");
  });

  it("enCompleteness counts filled fields", () => {
    const r = enCompleteness({ name: "A", description: "" }, ["name", "description", "slug"]);
    expect(r).toEqual({ status: "partial", filled: 1, total: 3 });
    expect(hasAnyLocalizedValue({ slug: "  " }, ["slug"])).toBe(false);
  });
});