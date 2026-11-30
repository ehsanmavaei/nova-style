import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requestCustomerOtp } from "@/server/auth/otp";
import { getMessagesForLocale } from "@/lib/i18n/messages";
import { resolveLocaleFromRequest } from "@/lib/i18n/resolve-locale";
import { translateWithMessages } from "@/lib/i18n/translate";
import { t } from "@/lib/i18n";
import { IR_MOBILE_REGEX } from "@/lib/validation/phone";

export const POST = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const schema = z.object({
    phone: z.string().regex(IR_MOBILE_REGEX),
  });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const locale = await resolveLocaleFromRequest(req);
    const messages = getMessagesForLocale(locale);
    const phoneIssue = parsed.error.flatten().fieldErrors.phone?.length;
    const key = phoneIssue ? "validation.phoneInvalid" : "validation.invalidInput";
    return NextResponse.json(
      { error: translateWithMessages(messages, locale, key) },
      { status: 400 },
    );
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const locale = await resolveLocaleFromRequest(req);
  const result = await requestCustomerOtp(parsed.data.phone, ip, locale);
  if (!result.ok) {
    const status = result.error === t("auth.customer.rateLimit") ? 429 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json({ ok: true });
});
