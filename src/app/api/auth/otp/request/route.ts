import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requestCustomerOtp } from "@/server/auth/otp";
import { t } from "@/lib/i18n";
import { IR_MOBILE_REGEX } from "@/lib/validation/phone";

export const POST = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const schema = z.object({
    phone: z.string().regex(IR_MOBILE_REGEX, t("validation.phoneInvalid")),
  });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors.phone?.[0] ?? t("validation.invalidInput") },
      { status: 400 },
    );
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const result = await requestCustomerOtp(parsed.data.phone, ip);
  if (!result.ok) {
    const status = result.error === t("auth.customer.rateLimit") ? 429 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json({ ok: true });
});
