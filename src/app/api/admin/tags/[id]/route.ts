import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/require-staff";
import { slugifyPersian } from "@/lib/catalog/slug";
import { upsertTagFaTranslation } from "@/server/content/sync-fa";
import { tagEnPayloadSchema } from "@/lib/admin/locale-payload";
import { syncTagEnTranslation } from "@/server/content/sync-en";

const schema = z.object({
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).optional(),
  en: tagEnPayloadSchema,
});

type Params = { params: Promise<{ id: string }> };

export const GET = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("products.read");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  const item = await prisma.tag.findUnique({ where: { id }, include: { translations: true } });
  if (!item) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
  return NextResponse.json({ item });
});

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("attributes.write");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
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
  const slug = parsed.data.slug?.trim() || slugifyPersian(parsed.data.name);
  try {
    const item = await prisma.$transaction(async (tx) => {
      const updated = await tx.tag.update({
        where: { id },
        data: { name: parsed.data.name.trim(), slug },
      });
      await upsertTagFaTranslation(tx, updated);
      if (parsed.data.en !== undefined) {
        await syncTagEnTranslation(tx, updated.id, parsed.data.en);
      }
      return updated;
    });
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});

export const DELETE = adminRoute(async (_req: Request, { params }: Params) => {
  const guard = await requireStaff("attributes.write");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  try {
    await prisma.tag.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});