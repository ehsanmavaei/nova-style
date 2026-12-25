import { afterEach, describe, expect, it } from "vitest";
import { publicRequestOrigin } from "@/lib/http/public-origin";

const ORIGINAL_APP_URL = process.env.APP_URL;

afterEach(() => {
  process.env.APP_URL = ORIGINAL_APP_URL;
});

describe("publicRequestOrigin", () => {
  it("uses the forwarded public host instead of the container bind address", () => {
    const req = new Request("https://0.0.0.0:3000/api/storefront/locale-redirect?path=%2F", {
      headers: {
        host: "nova.example",
        "x-forwarded-proto": "https",
      },
    });
    expect(publicRequestOrigin(req)).toBe("https://nova.example");
  });

  it("falls back to APP_URL when Host is the bind address", () => {
    process.env.APP_URL = "https://nova.example";
    const req = new Request("https://0.0.0.0:3000/api/storefront/locale-redirect?path=%2F", {
      headers: { host: "0.0.0.0:3000" },
    });
    expect(publicRequestOrigin(req)).toBe("https://nova.example");
  });
});
