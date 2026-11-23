import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import {
  listAdminProductImages,
  reorderProductImages,
  setMainProductImage,
} from "@/server/catalog/product-images";
import { t } from "@/lib/i18n";

const reorderSchema = z.object({
  order: z.array(z.string().uuid()).min(1),
});

const mainSchema = z.object({
  mainImageId: z.string().uuid(),
});

type Params = { params: Promise<{ id: string }> };

export const PATCH = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) {
    return guard.response;
  }
  const productId = (await params).id;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }

  const main = mainSchema.safeParse(body);
  if (main.success) {
    try {
      await setMainProductImage(productId, main.data.mainImageId);
      const images = await listAdminProductImages(productId);
      return NextResponse.json({ ok: true, images });
    } catch {
      return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
    }
  }

  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  try {
    await reorderProductImages(productId, parsed.data.order);
    const images = await listAdminProductImages(productId);
    return NextResponse.json({ ok: true, images });
  } catch {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
});