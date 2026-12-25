import { NextResponse } from "next/server";
import { handleZarinpalCallback } from "@/server/payments/handle-zarinpal-callback";
import { publicRequestOrigin } from "@/lib/http/public-origin";

export async function GET(req: Request): Promise<NextResponse> {
  const url = new URL(req.url);
  const result = await handleZarinpalCallback(url.searchParams, {
    cookieHeader: req.headers.get("cookie"),
  });
  return NextResponse.redirect(new URL(result.redirect, publicRequestOrigin(req)), { status: 302 });
}
