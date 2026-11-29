/** Avoid shared 429 rate limit on `/api/search/suggest` when many e2e specs run in one suite. */
export function searchSuggestHeaders(locale: "fa" | "en"): Record<string, string> {
  return {
    "x-shop-locale": locale,
    "x-forwarded-for": `e2e-${locale}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  };
}