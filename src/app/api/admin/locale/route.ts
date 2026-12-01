import { NextResponse } from "next/server";
import { z } from "zod";
import { adminRoute } from "@/lib/api/admin-route";
import { LOCALE_COOKIE, isShopLocale } from "@/i18n/config";
import { isSessionCookieSecure } from "@/server/auth/constants";
import { getCurrentStaff } from "@/server/auth/get-staff";
import { prisma } from "@/server/db/prisma";
import { clampLocaleForMode } from "@/lib/i18n/clamp-locale";
import { t } from "@/lib/i18n";
import { getLocaleModeSnapshot } from "@/server/settings/locale-mode";

const schema = z.object({
  locale: z.enum(["fa", "en"]),
});

export const POST = adminRoute(async (req: Request): Promise<NextResponse> => {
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

  let locale = parsed.data.locale;
  if (!isShopLocale(locale)) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }

  const { mode, defaultLocale } = await getLocaleModeSnapshot();
  locale = clampLocaleForMode(locale, mode, defaultLocale);

  const staff = await getCurrentStaff();
  if (!staff) {
    return NextResponse.json({ code: "unauthorized" }, { status: 401 });
  }

  await prisma.staffUser.update({
    where: { id: staff.id },
    data: { preferredLocale: locale },
  });

  const res = NextResponse.json({ ok: true, locale });
  res.cookies.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    secure: isSessionCookieSecure(),
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  return res;
});