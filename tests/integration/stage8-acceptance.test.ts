import argon2 from "argon2";
import { OrderStatus, StaffRole, StockLogReason } from "@prisma/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { GET as getReturnById } from "@/app/api/account/returns/[id]/route";
import { POST as postWebhooks } from "@/app/api/admin/webhooks/route";
import * as getCustomerModule from "@/server/auth/get-customer";
import * as getStaffModule from "@/server/auth/get-staff";
import { patchStaffUser } from "@/server/staff/manage";
import { filterAdminNavLinks } from "@/server/rbac/admin-nav";
import { adjustVariantStock } from "@/server/inventory/adjust-stock";
import { updateStoreTheme } from "@/server/settings/update-theme";
import { getDashboardSnapshot, reportSalesByDay } from "@/server/reports/sales";
import { logActivity } from "@/server/activity/write";
import { updateProduct } from "@/server/catalog/products";
import { deliverWebhook } from "@/server/webhooks/deliver";
import { encryptWebhookSecret } from "@/server/webhooks/encrypt-secret";
import { validateOutboundUrl } from "@/lib/security/outbound-url";

vi.mock("@/jobs/schedule-webhook-delivery", () => ({
  scheduleWebhookDeliveryJob: vi.fn().mockResolvedValue(undefined),
}));

describe.sequential("stage 8 acceptance (live db)", () => {
  const webhookEndpointIds: string[] = [];

  afterEach(async () => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    if (webhookEndpointIds.length) {
      await prisma.webhookDelivery.deleteMany({
        where: { endpointId: { in: webhookEndpointIds } },
      });
      await prisma.webhookEndpoint.deleteMany({ where: { id: { in: webhookEndpointIds } } });
      webhookEndpointIds.length = 0;
    }
  });

  it("1 — customer cannot read another customer's return by id", async () => {
    const phoneA = `0913${String(Date.now()).slice(-7)}`;
    const phoneB = `0914${String(Date.now()).slice(-7)}`;
    const [customerA, customerB] = await Promise.all([
      prisma.customer.create({ data: { phone: phoneA } }),
      prisma.customer.create({ data: { phone: phoneB } }),
    ]);
    const order = await prisma.order.create({
      data: {
        number: `RET-${Date.now()}`,
        customerId: customerA.id,
        phone: phoneA,
        status: OrderStatus.PAID,
        subtotal: 1000,
        discountTotal: 0,
        shippingTotal: 0,
        vatTotal: 0,
        grandTotal: 1000,
        shippingMethodName: "پست",
        shippingSnapshot: {},
        addressSnapshot: {},
      },
    });
    const ret = await prisma.returnRequest.create({
      data: { customerId: customerA.id, orderId: order.id, reason: "تست" },
    });
    vi.spyOn(getCustomerModule, "getCurrentCustomer").mockResolvedValue(customerB);
    const res = await getReturnById(new Request("http://localhost"), {
      params: Promise.resolve({ id: ret.id }),
    });
    expect(res.status).toBe(404);
  });

  it("2 — staff RBAC: forbidden APIs and nav matches permissions", async () => {
    const editor = await prisma.staffUser.create({
      data: {
        phone: `0921${String(Date.now()).slice(-7)}`,
        name: "ویرایشگر",
        passwordHash: await argon2.hash("x", { type: argon2.argon2id }),
        role: StaffRole.CONTENT_EDITOR,
      },
    });
    const handler = await prisma.staffUser.create({
      data: {
        phone: `0922${String(Date.now()).slice(-7)}`,
        name: "سفارش",
        passwordHash: await argon2.hash("x", { type: argon2.argon2id }),
        role: StaffRole.ORDER_HANDLER,
      },
    });
    const editorLinks = await filterAdminNavLinks(editor.id, editor.role);
    const handlerLinks = await filterAdminNavLinks(handler.id, handler.role);
    expect(editorLinks.some((l) => l.href === "/admin/orders")).toBe(false);
    expect(editorLinks.some((l) => l.href === "/admin/staff")).toBe(false);
    expect(handlerLinks.some((l) => l.href === "/admin/products")).toBe(false);
    expect(handlerLinks.some((l) => l.href === "/admin/staff")).toBe(false);

    const owner = await prisma.staffUser.findFirst({
      where: { role: StaffRole.OWNER, isActive: true, deletedAt: null },
    });
    expect(owner).toBeTruthy();
    await expect(patchStaffUser(owner!.id, { role: StaffRole.MANAGER })).rejects.toThrow(
      "last_owner",
    );
  });

  it("3 — webhooks: HMAC delivery, retry scheduling, blocked local URLs", async () => {
    expect(validateOutboundUrl("http://127.0.0.1/hook").ok).toBe(false);

    const owner = await prisma.staffUser.findFirstOrThrow({
      where: { role: StaffRole.OWNER, isActive: true, deletedAt: null },
    });
    vi.spyOn(getStaffModule, "getCurrentStaff").mockResolvedValue(owner);

    const bad = await postWebhooks(
      new Request("http://localhost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: "http://127.0.0.1:9999/hook",
          events: ["order.created"],
        }),
      }),
    );
    expect(bad.status).toBe(400);

    process.env.WEBHOOK_ENCRYPTION_KEY =
      process.env.WEBHOOK_ENCRYPTION_KEY ?? "test-webhook-key";
    const ciphertext = encryptWebhookSecret("retry-secret-hex");
    const endpoint = await prisma.webhookEndpoint.create({
      data: {
        url: `https://example.com/fail-hook-${Date.now()}`,
        secretCiphertext: ciphertext,
        events: ["order.created"],
        isActive: true,
      },
    });
    webhookEndpointIds.push(endpoint.id);
    const delivery = await prisma.webhookDelivery.create({
      data: {
        endpointId: endpoint.id,
        event: "order.created",
        payload: { n: 1 },
        status: "PENDING",
        attempts: 0,
      },
    });

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("nope", { status: 500 }) as Response,
    );
    try {
      const result = await deliverWebhook(delivery.id);
      expect(result.status).toBe("retry_scheduled");
      const updated = await prisma.webhookDelivery.findUnique({ where: { id: delivery.id } });
      expect(updated!.attempts).toBe(1);
      expect(updated!.nextAttemptAt).toBeTruthy();
    } finally {
      fetchMock.mockRestore();
    }
  }, 20_000);

  it("4 — activity log records staff actions without leaking secrets", async () => {
    const owner = await prisma.staffUser.findFirstOrThrow({
      where: { role: StaffRole.OWNER, isActive: true, deletedAt: null },
    });
    const category = await prisma.category.findFirstOrThrow();
    const product = await prisma.product.create({
      data: {
        name: "فعالیت",
        slug: `act-${Date.now()}`,
        normalizedName: "فعالیت",
        primaryCategoryId: category.id,
        status: "PUBLISHED",
        publishedAt: new Date(),
        categories: { create: { categoryId: category.id } },
        variants: {
          create: { sku: `ACT-${Date.now()}`, price: 50_000, onHand: 3, reserved: 0 },
        },
      },
      include: { variants: true },
    });
    const variantId = product.variants[0]!.id;
    await updateProduct(
      product.id,
      {
        name: product.name,
        primaryCategoryId: category.id,
        status: "PUBLISHED",
        variants: [
          {
            id: variantId,
            sku: product.variants[0]!.sku,
            price: 55_000,
            onHand: 5,
          },
        ],
      },
      owner.id,
    );
    await adjustVariantStock({
      variantId,
      newOnHand: 5,
      reason: StockLogReason.MANUAL,
      note: "تست لاگ",
      staffId: owner.id,
    });
    await updateStoreTheme(
      { primaryColor: "#112233", accentColor: "#445566", radius: "0.5rem" },
      owner.id,
    );
    await logActivity({
      staffId: owner.id,
      action: "probe",
      entityType: "test",
      entityId: "x",
      diff: { passwordHash: "leak", note: "ok" },
    });
    const rows = await prisma.activityLog.findMany({
      where: {
        staffId: owner.id,
        action: { in: ["adjust_stock", "update", "probe"] },
        entityType: { in: ["product", "product_variant", "store_settings", "test"] },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });
    expect(rows.some((r) => r.action === "adjust_stock" && r.staffId === owner.id)).toBe(true);
    expect(rows.some((r) => r.action === "update")).toBe(true);
    for (const row of rows) {
      const text = JSON.stringify(row.diff ?? {});
      expect(text).not.toMatch(/leak/i);
      expect(row.createdAt).toBeInstanceOf(Date);
    }
  });

  it("5 — dashboard month sales matches summed by-day report", async () => {
    const monthAgo = new Date(Date.now() - 30 * 86_400_000);
    const now = new Date();
    const [snapshot, days] = await Promise.all([
      getDashboardSnapshot(),
      reportSalesByDay(monthAgo, now),
    ]);
    const csvTotal = days.reduce((sum, row) => sum + row.total, 0);
    expect(snapshot.sales.month).toBe(csvTotal);
  });
});
