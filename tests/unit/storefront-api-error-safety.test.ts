import { describe, expect, it } from "vitest";
import { storefrontErrorMessage } from "@/lib/i18n/storefront-error-codes";

describe("storefront API error surface", () => {
  it("known codes map to catalog strings without stack traces", () => {
    const msg = storefrontErrorMessage("out_of_stock");
    expect(msg).toBeTruthy();
    expect(msg).not.toMatch(/prisma|stack|Error:/i);
  });

  it("unknown codes do not echo internal identifiers", () => {
    const msg = storefrontErrorMessage("totally_unknown_code_xyz");
    expect(msg).not.toContain("totally_unknown");
  });
});