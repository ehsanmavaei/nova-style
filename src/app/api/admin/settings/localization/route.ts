import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { LOCALE_MODES, type LocaleMode } from "@/lib/i18n/locale-mode";
import { updateLocaleMode } from "@/server/settings/locale-mode";
import { bootstrapRequestI18nFromRequest } from "@/lib/i18n/request-store";
import type { ShopLocale } from "@/i18n/config";

const schema = z.object({
  localeMode: z.enum(LOCALE_MODES),
  defaultLocale: z.enum(["fa", "en"]).optional(),
});

function resolveDefaultForMode(mode: LocaleMode, requested: ShopLocale | undefined): ShopLocale {
  if (mode === "FA_ONLY") return "fa";
  if (mode === "EN_ONLY") return "en";
  return requested ?? "fa";
}

export const PUT = adminRoute(async (req: Request) => {
  await bootstrapRequestI18nFromRequest(req);

  const guard = await requireStaff("settings.manage");
  if (!guard.ok) {
    return guard.response;
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }

  const { localeMode } = parsed.data;
  if (localeMode === "BOTH" && !parsed.data.defaultLocale) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }

  const defaultLocale = resolveDefaultForMode(localeMode, parsed.data.defaultLocale);
  await updateLocaleMode(localeMode, defaultLocale, guard.staff.id);

  return NextResponse.json({ ok: true, localeMode, defaultLocale });
});