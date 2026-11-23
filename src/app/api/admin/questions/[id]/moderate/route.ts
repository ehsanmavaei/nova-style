import { adminRoute } from "@/lib/api/admin-route";
import { QuestionStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

const schema = z.object({
  action: z.enum(["approve", "reject"]),
  answer: z.string().max(5000).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const POST = adminRoute(async (req: Request, ctx: Ctx) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const status = parsed.data.action === "approve" ? QuestionStatus.APPROVED : QuestionStatus.REJECTED;
  const answer =
    parsed.data.action === "approve" && parsed.data.answer?.trim()
      ? parsed.data.answer.trim()
      : undefined;
  try {
    const item = await prisma.question.update({
      where: { id },
      data: {
        status,
        ...(answer !== undefined
          ? { answer, answeredById: guard.staff.id }
          : parsed.data.action === "reject"
            ? { answer: null }
            : {}),
      },
    });
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
});
