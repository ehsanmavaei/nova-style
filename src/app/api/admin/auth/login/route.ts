import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { SessionSubject, ShopLocale as PrismaShopLocale } from "@prisma/client";
import { LOCALE_COOKIE, isShopLocale, type ShopLocale } from "@/i18n/config";
import { isSessionCookieSecure } from "@/server/auth/constants";
import { z } from "zod";
import { SESSION_DAYS } from "@/server/auth/constants";
import { createSession } from "@/server/auth/session";
import { generateSessionToken } from "@/server/auth/token";
import { getStaffSessionToken, setStaffSessionCookie } from "@/server/auth/session-cookie";
import { verifyStaffCredentials } from "@/server/auth/staff-auth";
import { deleteSessionByToken } from "@/server/auth/session";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { IR_MOBILE_REGEX } from "@/lib/validation/phone";

const schema = z.object({
  phone: z.string().regex(IR_MOBILE_REGEX),
  password: z.string().min(1),
});

export const POST = adminRoute(async (req: Request) => {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const loginLimit = process.env.E2E_OTP_ENABLED === "1" ? 500 : 20;
  const rl = memoryRateLimit(`staff-login:${ip}`, loginLimit, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ code: "auth_rate_limit" }, { status: 429 });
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

  const auth = await verifyStaffCredentials(parsed.data.phone, parsed.data.password);
  if (!auth.ok) {
    return NextResponse.json({ code: "staff_bad_credentials" }, { status: 401 });
  }

  const existing = await getStaffSessionToken();
  if (existing) {
    await deleteSessionByToken(existing);
  }

  const token = generateSessionToken();
  await createSession({
    subjectType: SessionSubject.STAFF,
    subjectId: auth.staff.id,
    token,
    days: SESSION_DAYS,
    userAgent: req.headers.get("user-agent"),
    ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });
  await setStaffSessionCookie(token);

  const preferred =
    auth.staff.preferredLocale === PrismaShopLocale.en ||
    auth.staff.preferredLocale === PrismaShopLocale.fa
      ? (auth.staff.preferredLocale as ShopLocale)
      : null;

  const res = NextResponse.json({ ok: true });
  if (preferred && isShopLocale(preferred)) {
    res.cookies.set(LOCALE_COOKIE, preferred, {
      httpOnly: false,
      sameSite: "lax",
      secure: isSessionCookieSecure(),
      path: "/",
      maxAge: 60 * 60 * 24 * 400,
    });
  }
  return res;
});
