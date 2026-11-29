"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useCallback, useEffect, useState } from "react";
import { StaffRole } from "@prisma/client";

import { FaDate } from "@/components/ui/fa-date";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readAdminError } from "@/lib/permissions/permission-labels";
import { RolePermissionsEditor } from "@/components/admin/staff/role-permissions-editor";

type StaffRow = {
  id: string;
  phone: string;
  name: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
};

const ROLES: StaffRole[] = ["OWNER", "MANAGER", "ORDER_HANDLER", "CONTENT_EDITOR"];

export function StaffPanel() {
  const { t } = useShopI18n();

  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [permissionKeys, setPermissionKeys] = useState<string[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  const [selectedRole, setSelectedRole] = useState<StaffRole>(StaffRole.ORDER_HANDLER);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [newRole, setNewRole] = useState<StaffRole>(StaffRole.CONTENT_EDITOR);
  const [message, setMessage] = useState<string | null>(null);
  const [messageError, setMessageError] = useState(false);

  function notify(text: string, isError = false) {
    setMessage(text);
    setMessageError(isError);
  }

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/staff");
    const data = await res.json();
    if (res.ok) {
      setStaff(data.staff ?? []);
      setPermissionKeys(data.permissionKeys ?? []);
      setRolePermissions(data.rolePermissions ?? {});
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const checked = new Set(rolePermissions[selectedRole] ?? []);

  function togglePerm(key: string) {
    setRolePermissions((prev) => {
      const next = new Set(prev[selectedRole] ?? []);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return { ...prev, [selectedRole]: [...next] };
    });
  }

  function toggleGroup(keys: string[]) {
    setRolePermissions((prev) => {
      const next = new Set(prev[selectedRole] ?? []);
      const allOn = keys.every((key) => next.has(key));
      for (const key of keys) {
        if (allOn) next.delete(key);
        else next.add(key);
      }
      return { ...prev, [selectedRole]: [...next] };
    });
  }

  async function saveRolePermissions() {
    setMessage(null);
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: selectedRole,
        permissionKeys: rolePermissions[selectedRole] ?? [],
      }),
    });
    notify(
      res.ok ? t("admin.staff.permissionsSaved") : await readAdminError(res, t("errors.generic")),
      !res.ok,
    );
  }

  async function createStaff(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, name, password, role: newRole }),
    });
    if (res.ok) {
      setPhone("");
      setName("");
      setPassword("");
      notify(t("admin.staff.created"));
      await load();
    } else {
      notify(await readAdminError(res, t("errors.generic")), true);
    }
  }

  async function toggleActive(row: StaffRow) {
    setMessage(null);
    const res = await fetch(`/api/admin/staff/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !row.isActive }),
    });
    if (!res.ok) {
      notify(await readAdminError(res, t("errors.generic")), true);
      return;
    }
    await load();
  }

  return (
    <div className="space-y-6">
      {message ? (
        <p className={`text-sm ${messageError ? "text-red-600" : "text-[var(--color-primary)]"}`}>{message}</p>
      ) : null}
      <section className="space-y-3 rounded border border-gray-200 bg-white p-4">
        <h2 className="font-semibold">{t("admin.staff.createTitle")}</h2>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={createStaff}>
          <Input placeholder={t("admin.staff.phone")} value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input placeholder={t("admin.staff.name")} value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            type="password"
            placeholder={t("admin.staff.password")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <select
            className="rounded-md border border-gray-200 px-3 py-2 text-sm"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as StaffRole)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`admin.staff.roles.${r}`)}
              </option>
            ))}
          </select>
          <Button type="submit" className="md:col-span-2">
            {t("admin.staff.create")}
          </Button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">{t("admin.staff.listTitle")}</h2>
        <ul className="divide-y divide-gray-100 rounded border border-gray-200 bg-white text-sm">
          {staff.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-gray-600">
                  {s.phone} · {t(`admin.staff.roles.${s.role}`)}
                  {!s.isActive ? ` · ${t("admin.staff.inactive")}` : ""}
                </p>
                <FaDate value={s.createdAt} withTime className="text-xs text-gray-500" />
              </div>
              <Button type="button" variant="secondary" onClick={() => void toggleActive(s)}>
                {s.isActive ? t("admin.staff.deactivate") : t("admin.staff.activate")}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded border border-gray-200 bg-white p-4">
        <h2 className="font-semibold">{t("admin.staff.permissionsTitle")}</h2>
        <select
          className="w-full max-w-xs rounded-md border border-gray-200 px-3 py-2 text-sm"
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value as StaffRole)}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {t(`admin.staff.roles.${r}`)}
            </option>
          ))}
        </select>
        <RolePermissionsEditor
          permissionKeys={permissionKeys}
          selected={checked}
          onToggle={togglePerm}
          onToggleGroup={toggleGroup}
        />
        <Button type="button" onClick={() => void saveRolePermissions()}>
          {t("admin.staff.savePermissions")}
        </Button>
      </section>
    </div>
  );
}
