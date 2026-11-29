import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/require-staff";
import { updateStoreTheme } from "@/server/settings/update-theme";

const schema = z.object({
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  radius: z.string().min(1).max(32),
});

export const PUT = adminRoute(async (req: Request) => {
  const guard = await requireStaff("settings.manage");
  if (!guard.ok) {
    return guard.response;
  }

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

  await updateStoreTheme(parsed.data, guard.staff.id);

  return NextResponse.json({ ok: true });
});
