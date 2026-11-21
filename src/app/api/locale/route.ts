import { NextResponse } from "next/server";
import { z } from "zod";
import { LOCALE_COOKIE, isShopLocale } from "@/i18n/config";
import { isSessionCookieSecure } from "@/server/auth/constants";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { bootstrapRequestI18nFromRequest } from "@/lib/i18n/request-store";
import { t } from "@/lib/i18n";

const schema = z.object({
  locale: z.enum(["fa", "en"]),
});

export async function POST(req: Request): Promise<NextResponse> {
  await bootstrapRequestI18nFromRequest(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }

  const locale = parsed.data.locale;
  if (!isShopLocale(locale)) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }

  const customer = await getCurrentCustomer();
  if (customer) {
    const { prisma } = await import("@/server/db/prisma");
    await prisma.customer.update({
      where: { id: customer.id },
      data: { preferredLocale: locale },
    });
  }

  const res = NextResponse.json({ ok: true, locale });
  res.cookies.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    secure: isSessionCookieSecure(),
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  return res;
}