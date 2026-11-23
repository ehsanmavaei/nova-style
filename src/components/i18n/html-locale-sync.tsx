"use client";

import { useEffect } from "react";
import { textDirection, type ShopLocale } from "@/i18n/config";

export function HtmlLocaleSync({ locale }: { locale: ShopLocale }) {
  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = textDirection(locale);
  }, [locale]);
  return null;
}