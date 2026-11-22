import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { removeCartItem, updateCartItem } from "@/server/cart/cart-service";
import { t } from "@/lib/i18n";

const patchSchema = z.object({ quantity: z.number().int().min(0).max(99) });

type Params = { params: Promise<{ id: string }> };

export const PATCH = storefrontRoute(async (req: Request, { params }: Params): Promise<NextResponse> => {
  const id = (await params).id;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    const cart = await updateCartItem(id, parsed.data.quantity);
    return NextResponse.json(cart);
  } catch {
    return NextResponse.json({ error: t("errors.generic") }, { status: 400 });
  }
});

export const DELETE = storefrontRoute(async (_req: Request, { params }: Params): Promise<NextResponse> => {
  const id = (await params).id;
  const cart = await removeCartItem(id);
  return NextResponse.json(cart);
});