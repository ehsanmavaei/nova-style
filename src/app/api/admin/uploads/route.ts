import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/require-staff";
import { attachProductImage } from "@/server/catalog/products";
import { processAndStoreProductImage } from "@/server/storage/image-pipeline";
import { mediaUrlFromKey } from "@/server/storage/config";
import { t } from "@/lib/i18n";

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(req: Request): Promise<NextResponse> {
  const guard = await requireStaff("products.write");
  if (!guard.ok) {
    return guard.response;
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }

  const file = form.get("file");
  const productId = String(form.get("productId") ?? "");
  if (!(file instanceof File) || !productId) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: t("catalog.upload.tooLarge") }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: t("catalog.upload.invalidType") }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const processed = await processAndStoreProductImage(buffer);
  await attachProductImage(productId, processed, file.name || "");

  return NextResponse.json({
    ok: true,
    keys: processed,
    urls: {
      thumb: mediaUrlFromKey(processed.keyThumb),
      md: mediaUrlFromKey(processed.keyMd),
      lg: mediaUrlFromKey(processed.keyLg),
    },
  });
}
