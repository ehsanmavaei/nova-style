import { storefrontRoute } from "@/lib/api/storefront-route";
import { NextResponse } from "next/server";
import { deleteSessionByToken } from "@/server/auth/session";
import { clearCustomerSessionCookie, getCustomerSessionToken } from "@/server/auth/session-cookie";

export const POST = storefrontRoute(async (): Promise<NextResponse> => {
  const existing = await getCustomerSessionToken();
  if (existing) {
    await deleteSessionByToken(existing);
  }
  await clearCustomerSessionCookie();
  return NextResponse.json({ ok: true });
});
