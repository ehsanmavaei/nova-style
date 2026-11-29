import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { resolveLocale } from "@/lib/i18n/resolve-locale";
import { listLocalizedProvinces } from "@/server/geo/localized-geo-list";

export const GET = storefrontRoute(async (): Promise<NextResponse> => {
  const locale = await resolveLocale();
  const items = await listLocalizedProvinces(locale);
  return NextResponse.json({ items });
});
