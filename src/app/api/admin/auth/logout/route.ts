import { NextResponse } from "next/server";
import { deleteSessionByToken } from "@/server/auth/session";
import { clearStaffSessionCookie, getStaffSessionToken } from "@/server/auth/session-cookie";

export async function POST(): Promise<NextResponse> {
  const existing = await getStaffSessionToken();
  if (existing) {
    await deleteSessionByToken(existing);
  }
  await clearStaffSessionCookie();
  return NextResponse.json({ ok: true });
}
