import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import {
  deleteProductImage,
  listAdminProductImages,
  replaceProductImage,
  updateProductImageAlt,
} from "@/server/catalog/product-images";
import { z } from "zod";
import { imageEnAltPayloadSchema } from "@/lib/admin/locale-payload";
import {
  PRODUCT_IMAGE_ALLOWED_TYPES,
  PRODUCT_IMAGE_MAX_BYTES,
} from "@/lib/catalog/product-images";

const altSchema = z.object({
  alt: z.string().max(500),
  en: imageEnAltPayloadSchema,
});

type Params = { params: Promise<{ id: string; imageId: string }> };

export const PATCH = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) {
    return guard.response;
  }
  const { id: productId, imageId } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = altSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  const ok = await updateProductImageAlt(productId, imageId, parsed.data.alt, parsed.data.en);
  if (!ok) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  const images = await listAdminProductImages(productId);
  return NextResponse.json({ ok: true, images });
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.write");
  if (!guard.ok) {
    return guard.response;
  }
  const { id: productId, imageId } = await params;
  const ok = await deleteProductImage(productId, imageId);
  if (!ok) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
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
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
    return NextResponse.json({ code: "catalog_upload_too_large" }, { status: 400 });
  }
  if (!PRODUCT_IMAGE_ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ code: "catalog_image_invalid_type" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  try {
    const ok = await replaceProductImage(productId, imageId, buffer, file.name || "");
    if (!ok) {
      return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
    }
    const images = await listAdminProductImages(productId);
    return NextResponse.json({ ok: true, images });
  } catch {
    return NextResponse.json({ code: "catalog_image_invalid_type" }, { status: 400 });
  }
});