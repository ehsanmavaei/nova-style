const ARABIC_TO_PERSIAN: Record<string, string> = {
  ي: "ی",
  ك: "ک",
  ة: "ه",
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

const DIACRITICS = /[\u064B-\u065F\u0670]/g;
const ZWNJ = /\u200c/g;
const ENGLISH_DIGITS: Record<string, string> = {
  "0": "0",
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
  "6": "6",
  "7": "7",
  "8": "8",
  "9": "9",
};

export function normalizePersianText(input: string): string {
  let s = input.trim().normalize("NFKC");
  s = s.replace(DIACRITICS, "");
  s = s.replace(ZWNJ, " ");
  for (const [from, to] of Object.entries(ENGLISH_DIGITS)) {
    s = s.replaceAll(from, to);
  }
  for (const [from, to] of Object.entries(ARABIC_TO_PERSIAN)) {
    s = s.split(from).join(to);
  }
  return s.replace(/\s+/g, " ").toLowerCase();
}

export function normalizeProductSearchName(name: string): string {
  return normalizePersianText(name);
}

export function normalizeEnglishSearchName(name: string): string {
  return name.trim().normalize("NFKC").toLowerCase().replace(/\s+/g, " ");
}