import { HomepageSectionType } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  ADMIN_HOMEPAGE_CONFIG_INVALID,
  parseHomepageSectionConfig,
} from "@/lib/admin/homepage-config-validate";

describe("homepage section config validation", () => {
  it("allows empty config for carousel sections", () => {
    expect(parseHomepageSectionConfig(HomepageSectionType.FEATURED, {})).toEqual({ ok: true, value: {} });
    expect(parseHomepageSectionConfig(HomepageSectionType.FEATURED, { stray: "x" }).ok).toBe(false);
  });

  it("allows string copy on TRUST and SOCIAL", () => {
    const input = { title: "Trust", subtitle: "Subtitle" };
    expect(parseHomepageSectionConfig(HomepageSectionType.TRUST, input)).toEqual({
      ok: true,
      value: input,
    });
    expect(parseHomepageSectionConfig(HomepageSectionType.SOCIAL, input).ok).toBe(true);
  });

  it("rejects non-object JSON", () => {
    const bad = parseHomepageSectionConfig(HomepageSectionType.TRUST, ["x"]);
    expect(bad).toEqual({ ok: false, code: ADMIN_HOMEPAGE_CONFIG_INVALID });
  });
});