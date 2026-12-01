import { LOCALES, type ShopLocale } from "@/i18n/config";

export const LOCALE_MODES = ["FA_ONLY", "EN_ONLY", "BOTH"] as const;
export type LocaleMode = (typeof LOCALE_MODES)[number];

export function parseLocaleMode(value: string | null | undefined): LocaleMode | null {
  if (!value) return null;
  const v = value.trim().toUpperCase().replace(/-/g, "_");
  if (v === "FA_ONLY" || v === "FAONLY" || v === "FA") return "FA_ONLY";
  if (v === "EN_ONLY" || v === "ENONLY" || v === "EN") return "EN_ONLY";
  if (v === "BOTH" || v === "BILINGUAL") return "BOTH";
  if (value === "fa") return "FA_ONLY";
  if (value === "en") return "EN_ONLY";
  return LOCALE_MODES.includes(value as LocaleMode) ? (value as LocaleMode) : null;
}

export function localeModeFromEnv(): LocaleMode | null {
  return parseLocaleMode(process.env.LOCALE_MODE);
}

export function enabledLocales(mode: LocaleMode): readonly ShopLocale[] {
  if (mode === "FA_ONLY") return ["fa"];
  if (mode === "EN_ONLY") return ["en"];
  return LOCALES;
}

export function isLocaleEnabledInMode(mode: LocaleMode, locale: ShopLocale): boolean {
  return (enabledLocales(mode) as readonly string[]).includes(locale);
}

export function isSingleLocaleMode(mode: LocaleMode): boolean {
  return mode !== "BOTH";
}

/** Primary content / URL locale: the sole enabled locale, or store default when BOTH. */
export function primaryLocaleForMode(mode: LocaleMode, storeDefaultLocale: ShopLocale): ShopLocale {
  if (mode === "FA_ONLY") return "fa";
  if (mode === "EN_ONLY") return "en";
  return storeDefaultLocale;
}

/** Translation-row anchor for merges: FA for FA_ONLY/BOTH, EN for EN_ONLY. */
export function contentPrimaryLocale(mode: LocaleMode): ShopLocale {
  if (mode === "EN_ONLY") return "en";
  return "fa";
}