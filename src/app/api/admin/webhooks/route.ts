import { adminRoute } from "@/lib/api/admin-route";
import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { requireStaff } from "@/server/auth/require-staff";
import { prisma } from "@/server/db/prisma";
import { encryptWebhookSecret } from "@/server/webhooks/encrypt-secret";
import { validateOutboundUrl } from "@/lib/security/outbound-url";
import { t } from "@/lib/i18n";

const EVENTS = ["order.created", "order.status_changed"] as const;

const createSchema = z.object({
  url: z.string().url().max(500),
  events: z.array(z.enum(EVENTS)).min(1),
  isActive: z.boolean().optional(),
});

const patchSchema = z.object({
  id: z.string().uuid(),
  url: z.string().url().max(500).optional(),
  events: z.array(z.enum(EVENTS)).min(1).optional(),
  isActive: z.boolean().optional(),
  rotateSecret: z.boolean().optional(),
});

export const GET = adminRoute(async () => {
  const guard = await requireStaff("integrations.manage");
  if (!guard.ok) return guard.response;
  const items = await prisma.webhookEndpoint.findMany({
    orderBy: { url: "asc" },
    select: { id: true, url: true, events: true, isActive: true },
  });
  return NextResponse.json({ items, availableEvents: EVENTS });
});

export const POST = adminRoute(async (req: Request) => {
  const guard = await requireStaff("integrations.manage");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const urlCheck = validateOutboundUrl(parsed.data.url);
  if (!urlCheck.ok) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const plainSecret = randomBytes(24).toString("hex");
  try {
    const item = await prisma.webhookEndpoint.create({
      data: {
        url: parsed.data.url,
        events: [...parsed.data.events],
        isActive: parsed.data.isActive ?? true,
        secretCiphertext: encryptWebhookSecret(plainSecret),
      },
      select: { id: true, url: true, events: true, isActive: true },
    });
    return NextResponse.json({ item, secret: plainSecret });
  } catch {
    return NextResponse.json({ error: t("errors.generic") }, { status: 500 });
  }
});

export const PUT = adminRoute(async (req: Request) => {
  const guard = await requireStaff("integrations.manage");
  if (!guard.ok) return guard.response;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: t("validation.invalidBody") }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  const data: {
    url?: string;
    events?: string[];
    isActive?: boolean;
    secretCiphertext?: string;
  } = {};
  if (parsed.data.url) {
    const urlCheck = validateOutboundUrl(parsed.data.url);
    if (!urlCheck.ok) {
      return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
    }
    data.url = parsed.data.url;
  }
  if (parsed.data.events) data.events = [...parsed.data.events];
  if (parsed.data.isActive != null) data.isActive = parsed.data.isActive;
  let secret: string | undefined;
  if (parsed.data.rotateSecret) {
    secret = randomBytes(24).toString("hex");
    data.secretCiphertext = encryptWebhookSecret(secret);
  }
  const item = await prisma.webhookEndpoint.update({
    where: { id: parsed.data.id },
    data,
    select: { id: true, url: true, events: true, isActive: true },
  });
  return NextResponse.json({ item, ...(secret ? { secret } : {}) });
});

export const DELETE = adminRoute(async (req: Request) => {
  const guard = await requireStaff("integrations.manage");
  if (!guard.ok) return guard.response;
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: t("validation.invalidInput") }, { status: 400 });
  }
  await prisma.webhookEndpoint.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
