import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { deleteSessionByToken } from "@/server/auth/session";
import { clearStaffSessionCookie, getStaffSessionToken } from "@/server/auth/session-cookie";

export const POST = adminRoute(async () => {
  const existing = await getStaffSessionToken();
  if (existing) {
    await deleteSessionByToken(existing);
  }
  await clearStaffSessionCookie();
  return NextResponse.json({ ok: true });
});
