import { NextResponse } from "next/server";
import { loadPublishedProductNames, rankSearchSuggestions } from "@/server/search/suggest";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { t } from "@/lib/i18n";

export async function GET(req: Request): Promise<NextResponse> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const rl = memoryRateLimit(`search:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: t("auth.customer.rateLimit") }, { status: 429 });
  }
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }
  const catalog = await loadPublishedProductNames();
  const ranked = rankSearchSuggestions(q, catalog, 10);
  return NextResponse.json({
    items: ranked.map((r) => ({ slug: r.slug, name: r.name })),
  });
}
