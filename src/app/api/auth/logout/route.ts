import { NextResponse } from "next/server";
import { deleteSessionByToken } from "@/server/auth/session";
import { clearCustomerSessionCookie, getCustomerSessionToken } from "@/server/auth/session-cookie";

export async function POST(): Promise<NextResponse> {
  const existing = await getCustomerSessionToken();
  if (existing) {
    await deleteSessionByToken(existing);
  }
  await clearCustomerSessionCookie();
  return NextResponse.json({ ok: true });
}
