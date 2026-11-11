import { describe, expect, it } from "vitest";
import { StaffRole } from "@prisma/client";
import { defaultPermissionsForRole } from "@/server/rbac/permissions";

describe("defaultPermissionsForRole", () => {
  it("OWNER includes integrations.manage and staff.manage", () => {
    const p = defaultPermissionsForRole(StaffRole.OWNER);
    expect(p).toContain("integrations.manage");
    expect(p).toContain("staff.manage");
  });

  it("MANAGER has integrations.manage but not staff.manage", () => {
    const p = defaultPermissionsForRole(StaffRole.MANAGER);
    expect(p).toContain("integrations.manage");
    expect(p).not.toContain("staff.manage");
  });

  it("ORDER_HANDLER does not have settings.manage", () => {
    const p = defaultPermissionsForRole(StaffRole.ORDER_HANDLER);
    expect(p).not.toContain("settings.manage");
  });
});
