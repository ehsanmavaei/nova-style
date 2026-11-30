/** SEO rules for filtered storefront listings (search + category). */

export function searchSeoPolicy(sp: {
  q?: string;
  page?: string;
  category?: string;
  sort?: string;
}): { canonicalPath: string; noindex: boolean } {
  const q = (sp.q ?? "").trim();
  const page = Number.parseInt(sp.page ?? "1", 10) || 1;
  const hasQuery = q.length >= 2;
  const hasBrowseNoise = Boolean(sp.category) || Boolean(sp.sort && sp.sort !== "new");
  if (!hasQuery) {
    return {
      canonicalPath: "/search",
      noindex: page > 1 || hasBrowseNoise,
    };
  }
  const canonicalPath = `/search?q=${encodeURIComponent(q)}`;
  return {
    canonicalPath,
    noindex: page > 1 || hasBrowseNoise,
  };
}

export function categoryListingSeoPolicy(sp: Record<string, string | string[] | undefined>): {
  canonicalPath: string;
  noindex: boolean;
} {
  const param = (key: string) => {
    const v = sp[key];
    return Array.isArray(v) ? v[0] : v;
  };
  const page = Number.parseInt(param("page") ?? "1", 10) || 1;
  const sort = param("sort");
  const noisy = Boolean(
    page > 1 ||
      param("brand") ||
      param("attr") ||
      param("sale") === "1" ||
      param("stock") ||
      param("min") ||
      param("max") ||
      param("view") ||
      (sort && sort !== "new"),
  );
  return { canonicalPath: "", noindex: noisy };
}