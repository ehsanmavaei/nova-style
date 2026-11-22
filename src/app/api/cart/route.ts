import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { getCartView } from "@/server/cart/cart-service";

export const GET = storefrontRoute(async (): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  const cart = await getCartView({ customerId: customer?.id });
  return NextResponse.json(cart);
});
