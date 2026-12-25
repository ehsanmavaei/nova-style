"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  phone: string;
  initialFirstName: string;
  initialLastName: string;
};

export function AccountProfileForm({ phone, initialFirstName, initialLastName }: Props) {
  const { t } = useShopI18n();
  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName }),
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage(j.error ?? t("errors.generic"));
        return;
      }
      setMessage(t("account.profile.saved"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void save(e)} className="max-w-md space-y-3">
      <div>
        <label className="text-sm text-gray-600">{t("account.profile.phone")}</label>
        <p dir="ltr" className="font-medium">
          {phone}
        </p>
      </div>
      <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder={t("account.profile.firstName")} />
      <Input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder={t("account.profile.lastName")} />
      <Button type="submit" loading={busy}>
        {t("account.profile.save")}
      </Button>
      {message && <p className="text-sm text-green-700">{message}</p>}
    </form>
  );
}
