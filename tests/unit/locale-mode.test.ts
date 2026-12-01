import { describe, expect, it } from "vitest";
import {
  contentPrimaryLocale,
  enabledLocales,
  parseLocaleMode,
  primaryLocaleForMode,
  isLocaleEnabledInMode,
} from "@/lib/i18n/locale-mode";

describe("locale-mode helpers", () => {
  it("parses env-style values", () => {
    expect(parseLocaleMode("EN_ONLY")).toBe("EN_ONLY");
    expect(parseLocaleMode("fa")).toBe("FA_ONLY");
    expect(parseLocaleMode("BOTH")).toBe("BOTH");
    expect(parseLocaleMode("nope")).toBeNull();
  });

  it("enabledLocales per mode", () => {
    expect(enabledLocales("FA_ONLY")).toEqual(["fa"]);
    expect(enabledLocales("EN_ONLY")).toEqual(["en"]);
    expect(enabledLocales("BOTH")).toEqual(["fa", "en"]);
  });

  it("contentPrimaryLocale keeps BOTH on fa", () => {
    expect(contentPrimaryLocale("FA_ONLY")).toBe("fa");
    expect(contentPrimaryLocale("EN_ONLY")).toBe("en");
    expect(contentPrimaryLocale("BOTH")).toBe("fa");
  });

  it("primaryLocale uses default only in BOTH", () => {
    expect(primaryLocaleForMode("FA_ONLY", "en")).toBe("fa");
    expect(primaryLocaleForMode("EN_ONLY", "fa")).toBe("en");
    expect(primaryLocaleForMode("BOTH", "en")).toBe("en");
  });

  it("isLocaleEnabledInMode", () => {
    expect(isLocaleEnabledInMode("FA_ONLY", "fa")).toBe(true);
    expect(isLocaleEnabledInMode("FA_ONLY", "en")).toBe(false);
    expect(isLocaleEnabledInMode("BOTH", "en")).toBe(true);
  });
});