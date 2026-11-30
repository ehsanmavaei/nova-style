import { describe, expect, it } from "vitest";
import { hasAnyLocalizedValue, trimLocalizedValue } from "@/lib/admin/localized-content";
import { isValidLocaleSlug } from "@/lib/admin/locale-slug";
import { productEnPayloadSchema } from "@/lib/admin/locale-payload";

describe("sync-en product helpers", () => {
  it("rejects invalid EN slug format", () => {
    const bad = productEnPayloadSchema.safeParse({ slug: "Bad Slug!" });
    expect(bad.success).toBe(false);
    expect(isValidLocaleSlug("ok-slug-2")).toBe(true);
  });

  it("empty EN fields mean no row material", () => {
    const fields = {
      name: "",
      shortDescription: "  ",
      slug: null as string | null,
    };
    expect(hasAnyLocalizedValue(fields, ["name", "shortDescription", "slug"])).toBe(false);
    expect(trimLocalizedValue("  en  ")).toBe("en");
  });
});