import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { addCartItem } from "@/server/cart/cart-service";

import { t } from "@/lib/i18n";

const schema = z.object({
  variantId: z.string().uuid(),
  quantity: z.number().int().positive().max(99),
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
  try {
    const cart = await addCartItem(parsed.data.variantId, parsed.data.quantity);
    return NextResponse.json(cart);
  } catch (e) {
    const code = e instanceof Error ? e.message : "cart_failed";
    if (code === "out_of_stock") {
      return NextResponse.json({ error: t("cart.errors.outOfStock") }, { status: 409 });
    }
    if (code === "variant_not_found") {
      return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 400 });
  }
});
