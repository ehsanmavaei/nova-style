import { describe, expect, it } from "vitest";
import {
  formatFaDate,
  formatFaDateTime,
  formatFaDateKey,
  parseDateValue,
} from "@/lib/date/format-fa";

describe("format-fa", () => {
  it("returns em dash for null and invalid input", () => {
    expect(formatFaDate(null)).toBe("—");
    expect(formatFaDate(undefined)).toBe("—");
    expect(formatFaDate("not-a-date")).toBe("—");
    expect(parseDateValue("")).toBeNull();
  });

  it("formats a known UTC instant in Tehran (Aban 1405)", () => {
    const iso = "2026-11-17T09:13:06.918Z";
    const text = formatFaDateTime(iso);
    expect(text).toContain("آبان");
    expect(text).toContain("۱۴۰۵");
    expect(text).toContain("۱۲:۴۳");
  });

  it("handles Tehran midnight boundary from UTC", () => {
    const utc = "2026-11-16T20:30:00.000Z";
    expect(formatFaDate(utc)).toContain("آبان");
    expect(formatFaDateTime(utc)).toContain("۰۰:۰۰");
    expect(formatFaDateKey("2026-11-17")).toContain("آبان");
  });
});