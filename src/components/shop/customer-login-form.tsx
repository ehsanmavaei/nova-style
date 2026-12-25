"use client";

import { useShopI18n } from "@/hooks/use-shop-i18n";
import { useState } from "react";
import { isShopLocale, type ShopLocale } from "@/i18n/config";
import { localizeStorefrontPath } from "@/lib/i18n/storefront-path";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  onVerified?: () => void;
  redirectTo?: string;
};

export function CustomerLoginForm({ onVerified, redirectTo }: Props) {
  const { t } = useShopI18n();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        setError(j.error ?? t("errors.generic"));
        return;
      }
      setStep("code");
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      if (!res.ok) {
        const j = (await res.json()) as { error?: string };
        setError(j.error ?? t("auth.customer.invalidCode"));
        return;
      }
      if (onVerified) {
        onVerified();
      } else {
        const m = window.location.pathname.match(/^\/(fa|en)(\/|$)/);
        const loc: ShopLocale = isShopLocale(m?.[1]) ? m![1]! : "fa";
        window.location.href = localizeStorefrontPath(redirectTo ?? "/", loc);
      }
    } catch {
      setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  if (step === "phone") {
    return (
      <form className="space-y-3" onSubmit={requestOtp}>
        <h1 className="text-lg font-bold text-gray-900">{t("auth.customer.titlePhone")}</h1>
        <label className="block space-y-1">
          <span className="text-sm text-gray-700">{t("auth.customer.phoneLabel")}</span>
          <Input
            dir="ltr"
            inputMode="numeric"
            autoComplete="tel"
            placeholder={t("auth.customer.phonePlaceholder")}
            value={phone}
            onChange={(ev) => setPhone(ev.target.value)}
            required
          />
        </label>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <Button type="submit" loading={loading}>
          {t("auth.customer.sendCode")}
        </Button>
      </form>
    );
  }

  return (
    <form className="space-y-3" onSubmit={verifyOtp}>
      <h1 className="text-lg font-bold text-gray-900">{t("auth.customer.titleCode")}</h1>
      <p className="text-sm text-gray-600">{t("auth.customer.codeHint", { phone })}</p>
      <label className="block space-y-1">
        <span className="text-sm text-gray-700">{t("auth.customer.codeLabel")}</span>
        <Input
          dir="ltr"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(ev) => setCode(ev.target.value)}
          maxLength={6}
          required
        />
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={loading}>
          {t("auth.customer.verify")}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setStep("phone")}>
          {t("auth.customer.changePhone")}
        </Button>
      </div>
    </form>
  );
}
