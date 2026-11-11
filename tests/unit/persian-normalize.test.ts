import { describe, expect, it } from "vitest";
import { normalizePersianText } from "@/lib/persian/normalize-text";

describe("persian text normalizer", () => {
  it("maps arabic letters to persian", () => {
    expect(normalizePersianText("كتاب")).toBe("کتاب");
    expect(normalizePersianText("علي")).toBe("علی");
  });

  it("collapses spaces", () => {
    expect(normalizePersianText("  پیراهن   مردانه  ")).toBe("پیراهن مردانه");
  });

  it("normalizes zwnj and english digits", () => {
    expect(normalizePersianText("می\u200cخواهم")).toBe("می خواهم");
    expect(normalizePersianText("phone 0912")).toBe("phone 0912");
  });
});

