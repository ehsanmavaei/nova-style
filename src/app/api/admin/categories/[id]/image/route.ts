import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { removeCategoryImage, replaceCategoryImage } from "@/server/catalog/category-image";
import { prisma } from "@/server/db/prisma";
import {
  PRODUCT_IMAGE_ALLOWED_TYPES,
  PRODUCT_IMAGE_MAX_BYTES,
} from "@/lib/catalog/product-images";
import { revalidateCategoryStorefront } from "@/server/cache/invalidate-categories";

type Params = { params: Promise<{ id: string }> };

export const POST = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("categories.write");
  if (!guard.ok) {
    return guard.response;
  }
  const categoryId = (await params).id;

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
    const processed = await replaceCategoryImage(categoryId, buffer);
    const updated = await prisma.category.findUnique({ where: { id: categoryId } });
    revalidateCategoryStorefront();
    return NextResponse.json({
      ok: true,
      imageKey: processed.keyThumb,
      item: updated,
    });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("categories.write");
  if (!guard.ok) {
    return guard.response;
  }
  const categoryId = (await params).id;
  try {
    await removeCategoryImage(categoryId);
    revalidateCategoryStorefront();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});