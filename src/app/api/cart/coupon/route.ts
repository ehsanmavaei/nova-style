import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { applyCartCoupon, CartCouponError, removeCartCoupon } from "@/server/cart/cart-coupon";
import { getCartView } from "@/server/cart/cart-service";

import { t } from "@/lib/i18n";
import { couponErrorMessage } from "@/lib/i18n/storefront-error-codes";

const applySchema = z.object({
  code: z.string().min(2).max(40),
});

export const POST = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = applySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const customer = await getCurrentCustomer();
  try {
    const cart = await applyCartCoupon(parsed.data.code, customer?.id);
    return NextResponse.json({ cart });
  } catch (e) {
    if (e instanceof CartCouponError) {
      return NextResponse.json({ error: couponErrorMessage(e.code), code: e.code }, { status: 400 });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});

export const DELETE = storefrontRoute(async (): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  try {
    await removeCartCoupon();
    const cart = await getCartView({ customerId: customer?.id });
    return NextResponse.json({ cart });
  } catch {
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});
