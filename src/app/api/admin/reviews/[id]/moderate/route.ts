import { adminRoute } from "@/lib/api/admin-route";
import { ReviewStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";

const schema = z.object({
  action: z.enum(["approve", "reject"]),
});

type Ctx = { params: Promise<{ id: string }> };

export const POST = adminRoute(async (req: Request, ctx: Ctx) => {
  const guard = await requireStaff("reviews.moderate");
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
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
  const status = parsed.data.action === "approve" ? ReviewStatus.APPROVED : ReviewStatus.REJECTED;
  try {
    const item = await prisma.review.update({
      where: { id },
      data: { status },
    });
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});
