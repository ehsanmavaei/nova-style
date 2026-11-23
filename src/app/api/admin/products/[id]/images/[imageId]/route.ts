import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import {
  deleteProductImage,
  listAdminProductImages,
  replaceProductImage,
} from "@/server/catalog/product-images";
import {
  PRODUCT_IMAGE_ALLOWED_TYPES,
  PRODUCT_IMAGE_MAX_BYTES,
} from "@/lib/catalog/product-images";
import { t } from "@/lib/i18n";

type Params = { params: Promise<{ id: string; imageId: string }> };

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) {
    return guard.response;
  }
  const { id: productId, imageId } = await params;
  const ok = await deleteProductImage(productId, imageId);
  if (!ok) {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
  const images = await listAdminProductImages(productId);
  return NextResponse.json({ ok: true, images });
});

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) {
    return guard.response;
  }
  const { id: productId, imageId } = await params;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
    return NextResponse.json({ error: t("catalog.upload.tooLarge") }, { status: 400 });
  }
  if (!PRODUCT_IMAGE_ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: t("catalog.products.imageInvalidType") }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  try {
    const ok = await replaceProductImage(productId, imageId, buffer, file.name || "");
    if (!ok) {
      return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
    }
    const images = await listAdminProductImages(productId);
    return NextResponse.json({ ok: true, images });
  } catch {
    return NextResponse.json({ error: t("catalog.products.imageInvalidType") }, { status: 400 });
  }
});