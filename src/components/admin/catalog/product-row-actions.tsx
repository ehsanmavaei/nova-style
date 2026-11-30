"use client";
import { useShopI18n } from "@/hooks/use-shop-i18n";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MoreVertical, Pencil, ExternalLink } from "lucide-react";


type Props = {
  productId: string;
  slug: string;
  enSlug?: string;
  published: boolean;
};

export function ProductRowActions({ productId, slug, enSlug, published }: Props) {
  const { t } = useShopI18n();

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className="btn-icon"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t("catalog.products.rowActions")}
        onClick={() => setOpen((v) => !v)}
      >
        <MoreVertical className="h-4 w-4" aria-hidden />
      </button>
      {open ? (
        <div
          className="absolute end-0 top-full z-20 mt-1 min-w-[10rem] rounded-xl border border-gray-200 bg-white p-1 shadow-lg"
          role="menu"
        >
          <Link
            role="menuitem"
            href={`/admin/products/${productId}`}
            className="menu-item"
            onClick={() => setOpen(false)}
          >
            <Pencil className="h-4 w-4 text-gray-500" aria-hidden />
            {t("catalog.products.edit")}
          </Link>
          {published ? (
            <>
              <a
                role="menuitem"
                href={`/fa/p/${slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="menu-item"
                onClick={() => setOpen(false)}
              >
                <ExternalLink className="h-4 w-4 text-gray-500" aria-hidden />
                {t("catalog.products.viewStorefront")}
              </a>
              <a
                role="menuitem"
                href={`/en/p/${enSlug?.trim() || slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="menu-item"
                onClick={() => setOpen(false)}
              >
                <ExternalLink className="h-4 w-4 text-gray-500" aria-hidden />
                {t("admin.localized.viewStorefrontEn")}
              </a>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
