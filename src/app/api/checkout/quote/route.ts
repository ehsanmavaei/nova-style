import { storefrontRoute } from "@/lib/api/storefront-route";
import { resolveLocaleFromRequest } from "@/lib/i18n/resolve-locale";
import type { ShopLocale } from "@/i18n/config";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { buildCheckoutQuote, QuoteError } from "@/server/checkout/build-quote";
import { t } from "@/lib/i18n";
import { storefrontErrorMessage } from "@/lib/i18n/storefront-error-codes";

const schema = z.object({
  addressId: z.string().uuid(),
  shippingMethodId: z.string().uuid().optional(),
});

export const POST = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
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
    const locale = (await resolveLocaleFromRequest(req)) as ShopLocale;
    const quote = await buildCheckoutQuote(
      customer.id,
      parsed.data.addressId,
      parsed.data.shippingMethodId,
      locale,
    );
    return NextResponse.json(quote);
  } catch (e) {
    if (e instanceof QuoteError) {
      return NextResponse.json(
        { error: storefrontErrorMessage(e.code), code: e.code },
        { status: e.code === "out_of_stock" || e.code === "price_changed" ? 409 : 400 },
      );
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});
