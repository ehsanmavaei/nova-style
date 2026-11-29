import { storefrontRoute } from "@/lib/api/storefront-route";
import { resolveLocaleFromRequest } from "@/lib/i18n/resolve-locale";
import type { ShopLocale } from "@/i18n/config";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import {
  CheckoutError,
  checkoutErrorMessage,
  createCheckoutOrder,
} from "@/server/checkout/create-order";
import { memoryRateLimit } from "@/server/rate-limit/memory";
import { t } from "@/lib/i18n";

const schema = z.object({
  addressId: z.string().uuid(),
  shippingMethodId: z.string().uuid(),
  expectedGrandTotal: z.number().int().nonnegative(),
  customerNote: z.string().max(2000).optional(),
});

export const POST = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const rl = memoryRateLimit(`checkout:${customer.id}`, 12, 60_000);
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
  const idempotencyKey = req.headers.get("Idempotency-Key")?.trim() || undefined;
  if (idempotencyKey && (idempotencyKey.length < 8 || idempotencyKey.length > 128)) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    const checkoutLocale = (await resolveLocaleFromRequest(req)) as ShopLocale;
    const order = await createCheckoutOrder(customer.id, parsed.data, idempotencyKey, checkoutLocale);
    return NextResponse.json({ order });
  } catch (e) {
    if (e instanceof CheckoutError) {
      return NextResponse.json(
        { error: checkoutErrorMessage(e.code), code: e.code },
        { status: e.status },
      );
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});
