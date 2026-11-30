import { adminRoute } from "@/lib/api/admin-route";
import type { Prisma } from "@prisma/client";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { upsertHomepageSectionFaTranslation } from "@/server/content/sync-fa";
import { homepageSectionEnPayloadSchema } from "@/lib/admin/locale-payload";
import { syncHomepageSectionEnTranslation } from "@/server/content/sync-en";
import { parseHomepageSectionConfig, ADMIN_HOMEPAGE_CONFIG_INVALID } from "@/lib/admin/homepage-config-validate";

const putSchema = z.object({
  config: z.record(z.string(), z.unknown()).optional(),
  isVisible: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  en: homepageSectionEnPayloadSchema,
});

type Params = { params: Promise<{ id: string }> };

export const PUT = adminRoute(async (req: Request, { params }: Params) => {
  const guard = await requireStaff("content.manage");
  if (!guard.ok) return guard.response;
  const id = (await params).id;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ code: "validation_invalid_body" }, { status: 400 });
  }
  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ code: "validation_invalid_input" }, { status: 400 });
  }

  const existing = await prisma.homepageSection.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }

  let config: Record<string, string> | undefined;
  if (parsed.data.config !== undefined) {
    const checked = parseHomepageSectionConfig(existing.type, parsed.data.config);
    if (!checked.ok) {
      return NextResponse.json({ code: ADMIN_HOMEPAGE_CONFIG_INVALID }, { status: 400 });
    }
    config = checked.value;
  }

  let enConfig: Record<string, string> | undefined;
  if (parsed.data.en?.config !== undefined) {
    const checked = parseHomepageSectionConfig(existing.type, parsed.data.en.config);
    if (!checked.ok) {
      return NextResponse.json({ code: ADMIN_HOMEPAGE_CONFIG_INVALID }, { status: 400 });
    }
    enConfig = checked.value;
  }

  try {
    const item = await prisma.$transaction(async (tx) => {
      const resolvedConfig =
        config !== undefined
          ? (config as Prisma.InputJsonValue)
          : (existing.config as Prisma.InputJsonValue);
      const updated = await tx.homepageSection.update({
        where: { id },
        data: {
          ...(config !== undefined ? { config: resolvedConfig } : {}),
          ...(parsed.data.isVisible !== undefined ? { isVisible: parsed.data.isVisible } : {}),
          ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
        },
      });
      await upsertHomepageSectionFaTranslation(tx, {
        id: updated.id,
        config: updated.config as Prisma.InputJsonValue,
      });
      if (parsed.data.en !== undefined) {
        await syncHomepageSectionEnTranslation(
          tx,
          updated.id,
          (enConfig ?? null) as Prisma.InputJsonValue | null,
        );
      }
      return updated;
    });
    revalidateTag("homepage");
    revalidatePath("/");
    return NextResponse.json({ item });
  } catch {
    return NextResponse.json({ code: "catalog_not_found" }, { status: 404 });
  }
});