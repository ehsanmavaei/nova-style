import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { processAndStoreProductImage } from "@/server/storage/image-pipeline";
import { t } from "@/lib/i18n";

const MAX_BYTES = 2 * 1024 * 1024;

export const POST = storefrontRoute(async (req: Request): Promise<NextResponse> => {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return NextResponse.json({ error: t("checkout.errors.loginRequired") }, { status: 401 });
  }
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
  if (file.size > MAX_BYTES || !file.type.startsWith("image/")) {
    return NextResponse.json({ error: t("catalog.upload.invalidType") }, { status: 400 });
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const processed = await processAndStoreProductImage(buffer, `reviews/${customer.id}`);
  const imageKey = processed.keyMd;
  return NextResponse.json({ imageKey });
});
