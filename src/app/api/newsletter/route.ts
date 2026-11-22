import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { subscribeNewsletter } from "@/server/newsletter/subscribe";
import { normalizeIrMobile } from "@/lib/validation/phone";
import { t } from "@/lib/i18n";
import { IR_MOBILE_REGEX } from "@/lib/validation/phone";
import { memoryRateLimit } from "@/server/rate-limit/memory";

const schema = z.object({
  phone: z.string().transform(normalizeIrMobile).refine((v) => IR_MOBILE_REGEX.test(v), t("validation.phoneInvalid")),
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
    return NextResponse.json({ error: t("validation.phoneInvalid") }, { status: 400 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rl = memoryRateLimit(`newsletter:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: t("auth.customer.rateLimit") }, { status: 429 });
  }
  try {
    const result = await subscribeNewsletter(parsed.data.phone);
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (e) {
    if (e instanceof Error && e.message === "invalid_phone") {
      return NextResponse.json({ error: t("validation.phoneInvalid") }, { status: 400 });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 400 });
  }
});
