import { NextResponse } from "next/server";
import { getStorefrontProductSummary } from "@/server/storefront/product-summary";

type Params = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, { params }: Params): Promise<NextResponse> {
  const { slug } = await params;
  const summary = await getStorefrontProductSummary(slug);
  if (!summary) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json(summary);
}
