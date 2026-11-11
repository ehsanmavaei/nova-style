import { describe, expect, it } from "vitest";
import { validateOutboundUrl } from "@/lib/security/outbound-url";

describe("stage 9 hardening helpers", () => {
  it("blocks private webhook-style URLs", () => {
    expect(validateOutboundUrl("http://localhost/x").ok).toBe(false);
    expect(validateOutboundUrl("http://10.0.0.1/x").ok).toBe(false);
    expect(validateOutboundUrl("https://example.com/hook").ok).toBe(true);
  });
});
