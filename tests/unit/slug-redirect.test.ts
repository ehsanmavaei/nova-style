import { describe, expect, it } from "vitest";
import { productPublicPath, shouldRecordSlugRedirect, slugifyPersian } from "@/lib/catalog/slug";

describe("product slug helpers", () => {
  it("builds public path", () => {
    expect(productPublicPath("hello-shirt")).toBe("/p/hello-shirt");
  });

  it("records redirect only when slug changes", () => {
    expect(shouldRecordSlugRedirect("a", "b")).toBe(true);
    expect(shouldRecordSlugRedirect("a", "a")).toBe(false);
  });

  it("slugifies persian text", () => {
    expect(slugifyPersian("پیراهن مردانه")).toBe("پیراهن-مردانه");
  });
});
