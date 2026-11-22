import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { PaymentStartError, startOrderPayment } from "@/server/payments/start-order-payment";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { t } from "@/lib/i18n";

const schema = z.object({ orderId: z.string().uuid() });

export const POST = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const rl = memoryRateLimit(`pay-start:${customer.id}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: t("auth.customer.rateLimit") }, { status: 429 });
  }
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
  try {
    const result = await startOrderPayment(parsed.data.orderId, customer.id);
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof PaymentStartError) {
      return NextResponse.json({ error: t("payment.errors.startFailed"), code: e.code }, { status: e.status });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});
