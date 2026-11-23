import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { processAndStoreProductImage } from "@/server/storage/image-pipeline";
import {
  PRODUCT_IMAGE_ALLOWED_TYPES,
  PRODUCT_IMAGE_MAX_BYTES,
} from "@/lib/catalog/product-images";
import { t } from "@/lib/i18n";

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;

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
  let processed;
  try {
    processed = await processAndStoreProductImage(buffer, "banners");
  } catch {
    return NextResponse.json({ error: t("catalog.products.imageInvalidType") }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    imageKey: processed.keyLg,
    mobileImageKey: processed.keyMd,
  });
});