import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { getCartView } from "@/server/cart/cart-service";

export async function GET(): Promise<NextResponse> {
  const customer = await getCurrentCustomer();
  const cart = await getCartView({ customerId: customer?.id });
  return NextResponse.json(cart);
}
