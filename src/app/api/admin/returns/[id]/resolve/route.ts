import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { staffResolveReturn } from "@/server/orders/return-request";

const schema = z.object({
  approve: z.boolean(),
  restock: z.boolean(),
  staffNote: z.string().max(1000).optional(),
});

type Params = { params: Promise<{ id: string }> };

export const POST = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("returns.manage");
  if (!guard.ok) return guard.response;
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }
  try {
    await staffResolveReturn({
      returnId: id,
      staffId: guard.staff.id,
      ...parsed.data,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ code: "generic" }, { status: 409 });
  }
});
