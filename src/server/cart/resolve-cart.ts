import { CartStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import {
  ensureGuestCartCookie,
  getGuestCartTokenFromCookie,
  hashGuestToken,
  newGuestToken,
} from "./guest-token";

export type ResolveCartOptions = {
  /** When false, guests without a cart cookie get no cart (safe for RSC pages that cannot set cookies). */
  createIfMissing?: boolean;
};

export async function resolveActiveCartId(
  options?: ResolveCartOptions,
): Promise<string | null> {
  const createIfMissing = options?.createIfMissing !== false;
  const customer = await getCurrentCustomer();
  if (customer) {
    let cart = await prisma.cart.findFirst({
      where: { customerId: customer.id, status: CartStatus.ACTIVE },
    });
    if (!cart) {
      if (!createIfMissing) {
        return null;
      }
      cart = await prisma.cart.create({
        data: { customerId: customer.id, status: CartStatus.ACTIVE },
      });
    }
    return cart.id;
  }
  let token = await getGuestCartTokenFromCookie();
  if (!token) {
    if (!createIfMissing) {
      return null;
    }
    token = newGuestToken();
    await ensureGuestCartCookie(token);
  }
  const hash = hashGuestToken(token);
  let cart = await prisma.cart.findFirst({
    where: { guestTokenHash: hash, status: CartStatus.ACTIVE },
  });
  if (!cart) {
    cart = await prisma.cart.create({
      data: { guestTokenHash: hash, status: CartStatus.ACTIVE },
    });
  }
  return cart.id;
}
