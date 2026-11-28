import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { loadPublishedProductNames, rankSearchSuggestions } from "@/server/search/suggest";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { resolveLocaleFromRequest } from "@/lib/i18n/resolve-locale";

import { t } from "@/lib/i18n";

export const GET = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const rl = memoryRateLimit(`search:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: t("auth.customer.rateLimit") }, { status: 429 });
  }
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }
  const locale = await resolveLocaleFromRequest(req);
  const catalog = await loadPublishedProductNames(locale);
  const ranked = rankSearchSuggestions(q, catalog, locale, 10);
  return NextResponse.json({
    items: ranked.map((r) => ({ slug: r.slug, name: r.name })),
  });
});
