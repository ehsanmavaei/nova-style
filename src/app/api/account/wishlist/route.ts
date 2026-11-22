import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { addWishlistItem, removeWishlistItem } from "@/server/wishlist/toggle-wishlist";
import { t } from "@/lib/i18n";

const postSchema = z.object({
  variantId: z.string().uuid(),
});

export const GET = storefrontRoute(async (): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const items = await prisma.wishlistItem.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
        },
      },
      variant: { select: { id: true, sku: true, price: true } },
    },
  });
  return NextResponse.json({ items, variantIds: items.map((i) => i.variantId).filter(Boolean) });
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
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    await addWishlistItem(customer.id, parsed.data.variantId);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Error && e.message === "not_found") {
      return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
    }
    return NextResponse.json({ error: t("errors.generic") }, { status: 400 });
  }
});

export const DELETE = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
  const variantId = new URL(req.url).searchParams.get("variantId");
  if (!variantId) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  await removeWishlistItem(customer.id, variantId);
  return NextResponse.json({ ok: true });
});
