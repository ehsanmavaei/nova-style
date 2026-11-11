import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/server/auth/get-customer";

export async function GET(): Promise<NextResponse> {
  const c = await getCurrentCustomer();
  if (!c) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      id: c.id,
      phone: c.phone,
      firstName: c.firstName,
      lastName: c.lastName,
    },
  });
}
