import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedTextField, requireFaRow } from "./entity-merge";

type BannerTranslation = {
  bannerId: string;
  locale: ShopLocale;
  title: string;
  subtitle?: string | null;
  ctaLabel?: string | null;
};

export function mapBannerForStorefront<
  T extends {
    id: string;
    title: string;
    subtitle: string | null;
    ctaLabel: string | null;
    imageKey: string;
    mobileImageKey: string | null;
    link: string | null;
    translations: BannerTranslation[];
  },
>(row: T, locale: ShopLocale) {
  const bucket = groupTranslationsByParent(
    row.translations.map((t) => ({ ...t, bannerId: row.id })),
    "bannerId",
    locale,
  ).get(row.id);
  const fa = requireFaRow(bucket, "banner");
  const active = locale === "fa" ? fa : bucket?.active;

  return {
    ...row,
    title: mergedTextField(locale, fa.title, active?.title) ?? row.title,
    subtitle: mergedTextField(locale, fa.subtitle, active?.subtitle),
    ctaLabel: mergedTextField(locale, fa.ctaLabel, active?.ctaLabel),
  };
}

export function mapBannersForStorefront<
  T extends {
    id: string;
    title: string;
    subtitle: string | null;
    ctaLabel: string | null;
    imageKey: string;
    mobileImageKey: string | null;
    link: string | null;
    translations: BannerTranslation[];
  },
>(rows: T[], locale: ShopLocale) {
  return rows.map((r) => mapBannerForStorefront(r, locale));
}