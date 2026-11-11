import { StockLogReason } from "@prisma/client";
import { describe, expect, it } from "vitest";

function validateAdjustNote(reason: StockLogReason, note: string): boolean {
  if (reason === StockLogReason.MANUAL) {
    return note.trim().length >= 2;
  }
  return note.trim().length >= 2;
}

describe("manual stock adjust rules", () => {
  it("requires a note for manual reason", () => {
    expect(validateAdjustNote(StockLogReason.MANUAL, "  ")).toBe(false);
    expect(validateAdjustNote(StockLogReason.MANUAL, "شمارش انبار")).toBe(true);
  });
});
