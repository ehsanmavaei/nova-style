import { describe, expect, it } from "vitest";
import { validateRemoteImageUrl } from "@/lib/catalog/image-url";

describe("remote image URL policy", () => {
  it("allows public https", () => {
    expect(validateRemoteImageUrl("https://example.com/a.jpg").ok).toBe(true);
  });

  it("blocks localhost", () => {
    const r = validateRemoteImageUrl("http://localhost/img.png");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.code).toBe("blocked_image_url_host");
    }
  });

  it("blocks private ipv4", () => {
    expect(validateRemoteImageUrl("http://192.168.1.1/x.webp").ok).toBe(false);
    expect(validateRemoteImageUrl("http://10.0.0.5/x.webp").ok).toBe(false);
    expect(validateRemoteImageUrl("http://169.254.1.1/x.webp").ok).toBe(false);
  });

  it("blocks non-http schemes", () => {
    const r = validateRemoteImageUrl("ftp://example.com/a.jpg");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.code).toBe("invalid_image_url_scheme");
    }
  });
});
