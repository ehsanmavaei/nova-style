import { describe, expect, it } from "vitest";
import { enterRequestI18n } from "@/lib/i18n/request-store";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { couponErrorMessage, storefrontErrorMessage } from "@/lib/i18n/storefront-error-codes";

describe("storefront error code → message", () => {
  it("maps coupon and checkout codes in EN", () => {
    enterRequestI18n({ locale: "en", messages: getMessagesForLocale("en") });
    expect(couponErrorMessage("expired")).toMatch(/expir/i);
    expect(couponErrorMessage("min_order")).toMatch(/minimum/i);
    expect(storefrontErrorMessage("out_of_stock")).toMatch(/stock/i);
    expect(storefrontErrorMessage("invalid_code")).toMatch(/invalid|code/i);
  });

  it("maps OTP-related validation in FA", () => {
    enterRequestI18n({ locale: "fa", messages: getMessagesForLocale("fa") });
    expect(storefrontErrorMessage("out_of_stock")).toMatch(/موجودی/);
    expect(couponErrorMessage("not_found")).toMatch(/یافت نشد/);
  });
});