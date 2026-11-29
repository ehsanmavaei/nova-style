"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import { useState } from "react";

import { adminErrorText } from "@/lib/permissions/permission-labels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export function StaffLoginForm() {
  const { t } = useShopI18n();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ phone, password }),
      });
      if (!res.ok) {
        let message = t("errors.generic");
        try {
          const j = (await res.json()) as { error?: string; message?: string };
          message = adminErrorText(j, t("errors.generic"));
        } catch {
          if (res.status === 403) {
            message = t("errors.permissionDenied");
          }
        }
        setError(message);
        return;
      }
      window.location.replace("/admin/dashboard");
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md space-y-4">
      <h1 className="text-xl font-bold text-gray-900">{t("auth.staff.loginTitle")}</h1>
      <form className="space-y-3" onSubmit={onSubmit}>
        <label className="block space-y-1">
          <span className="text-sm text-gray-700">{t("auth.staff.phone")}</span>
          <Input
            name="phone"
            dir="ltr"
            autoComplete="tel"
            inputMode="tel"
            value={phone}
            onChange={(ev) => setPhone(ev.target.value)}
            required
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-gray-700">{t("auth.staff.password")}</span>
          <Input
            name="password"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
            required
          />
        </label>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button type="submit" loading={loading}>
          {t("auth.staff.submit")}
        </Button>
      </form>
    </Card>
  );
}
