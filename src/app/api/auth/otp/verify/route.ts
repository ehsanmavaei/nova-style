import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { SessionSubject } from "@prisma/client";
import { z } from "zod";
import { verifyCustomerOtp } from "@/server/auth/otp";
import { SESSION_DAYS } from "@/server/auth/constants";
import { createSession, deleteSessionByToken } from "@/server/auth/session";
import { generateSessionToken } from "@/server/auth/token";
import { getCustomerSessionToken, setCustomerSessionCookie } from "@/server/auth/session-cookie";
import { getGuestCartTokenFromCookie } from "@/server/cart/guest-token";
import { mergeGuestCartIntoCustomer } from "@/server/cart/merge-guest-cart";
import { t } from "@/lib/i18n";
import { IR_MOBILE_REGEX } from "@/lib/validation/phone";

const schema = z.object({
  phone: z.string().regex(IR_MOBILE_REGEX),
  code: z.string().regex(/^\d{6}$/, t("validation.codeSixDigits")),
});

export const POST = storefrontRoute(async (req: Request): Promise<NextResponse> => {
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

  const result = await verifyCustomerOtp(parsed.data.phone, parsed.data.code);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const guestToken = await getGuestCartTokenFromCookie();
  await mergeGuestCartIntoCustomer(result.customerId, guestToken);

  const existing = await getCustomerSessionToken();
  if (existing) {
    await deleteSessionByToken(existing);
  }

  const token = generateSessionToken();
  await createSession({
    subjectType: SessionSubject.CUSTOMER,
    subjectId: result.customerId,
    token,
    days: SESSION_DAYS,
    userAgent: req.headers.get("user-agent"),
    ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });
  await setCustomerSessionCookie(token);

  return NextResponse.json({ ok: true });
});
