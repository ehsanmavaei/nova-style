import argon2 from "argon2";
import { StaffRole } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/db/prisma";
import { POST as postOrderStatus } from "@/app/api/admin/orders/[id]/status/route";
import { PUT as putProduct } from "@/app/api/admin/products/[id]/route";
import { POST as postInventoryAdjust } from "@/app/api/admin/inventory/adjust/route";
import { POST as postStaff } from "@/app/api/admin/staff/route";
import * as getStaffModule from "@/server/auth/get-staff";

async function makeStaff(role: StaffRole) {
  const phone = `0920${String(Date.now()).slice(-7)}${Math.floor(Math.random() * 9)}`;
  const passwordHash = await argon2.hash("test-pass-12345", { type: argon2.argon2id });
  return prisma.staffUser.create({
    data: { phone, name: `تست ${role}`, passwordHash, role },
  });
}

describe("admin RBAC permissions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("CONTENT_EDITOR", () => {
    let staff: Awaited<ReturnType<typeof makeStaff>>;
    beforeEach(async () => {
      staff = await makeStaff(StaffRole.CONTENT_EDITOR);
      await prisma.rolePermission.deleteMany({
        where: {
          role: StaffRole.CONTENT_EDITOR,
          permissionKey: { in: ["orders.write", "products.write", "inventory.adjust", "staff.manage"] },
        },
      });
      vi.spyOn(getStaffModule, "getCurrentStaff").mockResolvedValue(staff);
    });

    it("denies orders.write, products.write, inventory.adjust, staff.manage", async () => {
      const orderId = "00000000-0000-0000-0000-000000000001";
      const productId = "00000000-0000-0000-0000-000000000002";
      const variantId = "00000000-0000-0000-0000-000000000003";

      const statusRes = await postOrderStatus(
        new Request("http://localhost", {
          method: "POST",
          body: JSON.stringify({ status: "PAID" }),
        }),
        { params: Promise.resolve({ id: orderId }) },
      );
      expect(statusRes.status).toBe(403);

      const productRes = await putProduct(
        new Request("http://localhost", {
          method: "PUT",
          body: JSON.stringify({ name: "x" }),
        }),
        { params: Promise.resolve({ id: productId }) },
      );
      expect(productRes.status).toBe(403);

      const invRes = await postInventoryAdjust(
        new Request("http://localhost", {
          method: "POST",
          body: JSON.stringify({
            variantId,
            newOnHand: 1,
            reason: "MANUAL",
            note: "test",
          }),
        }),
      );
      expect(invRes.status).toBe(403);

      const staffRes = await postStaff(
        new Request("http://localhost", {
          method: "POST",
          body: JSON.stringify({
            phone: "09111111111",
            name: "n",
            password: "long-enough-pass",
            role: StaffRole.CONTENT_EDITOR,
          }),
        }),
      );
      expect(staffRes.status).toBe(403);
    });
  });

  describe("ORDER_HANDLER", () => {
    let staff: Awaited<ReturnType<typeof makeStaff>>;
    beforeEach(async () => {
      staff = await makeStaff(StaffRole.ORDER_HANDLER);
      vi.spyOn(getStaffModule, "getCurrentStaff").mockResolvedValue(staff);
    });

    it("allows orders.write but not products.write", async () => {
      const orderId = "00000000-0000-0000-0000-000000000099";
      const productId = "00000000-0000-0000-0000-000000000088";

      const statusRes = await postOrderStatus(
        new Request("http://localhost", {
          method: "POST",
          body: JSON.stringify({ status: "PAID" }),
        }),
        { params: Promise.resolve({ id: orderId }) },
      );
      expect(statusRes.status).not.toBe(403);

      const productRes = await putProduct(
        new Request("http://localhost", {
          method: "PUT",
          body: JSON.stringify({ name: "x" }),
        }),
        { params: Promise.resolve({ id: productId }) },
      );
      expect(productRes.status).toBe(403);
    });
  });
});
