import { describe, expect, it } from "vitest";
import { t } from "@/lib/i18n";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { enterRequestI18n } from "@/lib/i18n/request-store";

describe("request i18n bind", () => {
  it("uses English messages after the request locale is bound", async () => {
    enterRequestI18n({ locale: "en", messages: getMessagesForLocale("en") });
    await Promise.resolve();
    expect(t("store.nav.menu")).toBe("Menu");
    expect(t("store.aria.loginRegister")).toBe("Sign in / Register");
    expect(t("store.bottom.home")).toBe("Home");
    expect(t("coupon.title")).toBe("Discount code");
  });

  it("keeps Farsi messages when the bound locale is Farsi", async () => {
    enterRequestI18n({ locale: "fa", messages: getMessagesForLocale("fa") });
    await Promise.resolve();
    expect(t("store.nav.menu")).toBe("منو");
    expect(t("store.bottom.home")).toBe("خانه");
  });
});
