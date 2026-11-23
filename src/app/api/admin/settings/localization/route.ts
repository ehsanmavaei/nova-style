import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { updateDefaultLocale } from "@/server/settings/update-default-locale";
import { bootstrapRequestI18nFromRequest } from "@/lib/i18n/request-store";
import { t } from "@/lib/i18n";

const schema = z.object({
  defaultLocale: z.enum(["fa", "en"]),
});

export const PUT = adminRoute(async (req: Request) => {
  await bootstrapRequestI18nFromRequest(req);

  const guard = await requireStaff("settings.manage");
  if (!guard.ok) {
    return guard.response;
  }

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

  await updateDefaultLocale(parsed.data.defaultLocale, guard.staff.id);

  return NextResponse.json({ ok: true });
});