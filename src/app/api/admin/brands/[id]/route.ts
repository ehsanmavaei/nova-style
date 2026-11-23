import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { slugifyPersian } from "@/lib/catalog/slug";
import { t } from "@/lib/i18n";

const schema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  isActive: z.boolean().optional(),
});

type Params = { params: Promise<{ id: string }> };

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("brands.write");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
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
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.name);
  try {
    const item = await prisma.brand.update({
      where: { id },
      data: {
        name: parsed.data.name.trim(),
        slug,
        description: parsed.data.description?.trim() || null,
        isActive: parsed.data.isActive,
        deletedAt: null,
      },
    });
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("brands.write");
  if (!guard.ok) {
    return guard.response;
  }
  const id = (await params).id;
  const exists = await prisma.brand.findFirst({ where: { id, deletedAt: null } });
  if (!exists) {
    return NextResponse.json({ error: t("catalog.errors.notFound") }, { status: 404 });
  }
  await prisma.brand.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
  return NextResponse.json({ ok: true });
});
