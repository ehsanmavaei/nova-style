import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveLocale } from "@/lib/i18n/resolve-locale";
import { listLocalizedCities } from "@/server/geo/localized-geo-list";
import { t } from "@/lib/i18n";

export const GET = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const provinceId = new URL(req.url).searchParams.get("provinceId");
  const parsed = z.string().uuid().safeParse(provinceId);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const locale = await resolveLocale();
  const items = await listLocalizedCities(parsed.data, locale);
  return NextResponse.json({ items, provinceId: parsed.data });
});
