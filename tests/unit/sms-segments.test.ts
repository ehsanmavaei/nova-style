import { describe, expect, it } from "vitest";
import { smsSegmentInfo, smsUsesUcs2 } from "@/lib/sms/segments";

describe("sms segments", () => {
  it("uses UCS-2 for Persian text", () => {
    expect(smsUsesUcs2("سلام")).toBe(true);
    const info = smsSegmentInfo("سلام");
    expect(info.encoding).toBe("ucs2");
    expect(info.singleSegmentLimit).toBe(70);
  });

  it("uses GSM-7 for short Latin", () => {
    const info = smsSegmentInfo("Hello");
    expect(info.encoding).toBe("gsm7");
    expect(info.singleSegmentLimit).toBe(160);
    expect(info.overSingleSegment).toBe(false);
  });

  it("warns when over one segment", () => {
    const long = "a".repeat(161);
    expect(smsSegmentInfo(long).overSingleSegment).toBe(true);
  });
});