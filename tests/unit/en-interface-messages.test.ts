import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import fa from "../../messages/fa.json";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { translateWithMessages } from "@/lib/i18n/translate";

const PERSIAN = /[\u0600-\u06FF]/;

/** English UI strings that may mention Persian letters as examples. */
const EN_PERSIAN_ALLOWLIST = new Set(["store.search.noResultsTipSpell"]);

const CHROME_KEYS = [
  "store.nav.menu",
  "store.nav.closeMenu",
  "store.nav.categories",
  "store.nav.search",
  "store.nav.cart",
  "store.nav.cartShort",
  "store.aria.loginRegister",
  "store.aria.login",
  "store.aria.mainNav",
  "store.aria.productCategoriesNav",
  "store.bottom.home",
  "store.bottom.search",
  "store.bottom.categories",
  "store.bottom.account",
  "store.bottom.label",
  "store.footer.contactInfo",
  "coupon.title",
  "coupon.placeholder",
  "coupon.apply",
  "store.search.title",
  "store.search.placeholder",
  "store.search.filterCategory",
  "store.search.allCategories",
  "locale.label",
  "locale.fa",
  "locale.en",
] as const;

function getByPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const part of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function collectStrings(value: unknown, path: string, out: { path: string; text: string }[]): void {
  if (typeof value === "string") {
    out.push({ path, text: value });
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      collectStrings(child, path ? `${path}.${key}` : key, out);
    }
  }
}

describe("English interface messages", () => {
  it("keeps storefront chrome keys in English", () => {
    const messages = getMessagesForLocale("en");
    for (const key of CHROME_KEYS) {
      const text = translateWithMessages(messages, "en", key);
      expect(text, key).not.toMatch(PERSIAN);
      expect(text, key).not.toBe(key);
      expect(translateWithMessages(getMessagesForLocale("fa"), "fa", key)).toBe(
        getByPath(fa, key),
      );
    }
  });

  it("does not leave Persian copy in the English catalog", () => {
    const strings: { path: string; text: string }[] = [];
    collectStrings(en, "", strings);
    const offenders = strings.filter(
      (row) => PERSIAN.test(row.text) && !EN_PERSIAN_ALLOWLIST.has(row.path),
    );
    expect(offenders, JSON.stringify(offenders, null, 2)).toEqual([]);
  });
});
