import type { ShopLocale } from "@/i18n/config";
import { groupTranslationsByParent, mergedTextField } from "./entity-merge";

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
>(row: T, locale: ShopLocale, contentPrimary: ShopLocale = "fa") {
  const bucket = groupTranslationsByParent(
    row.translations.map((t) => ({ ...t, bannerId: row.id })),
    "bannerId",
    locale,
    contentPrimary,
  ).get(row.id);

  return {
    ...row,
    title:
      mergedTextField(
        locale,
        contentPrimary,
        bucket?.primary?.title,
        bucket?.active?.title,
        bucket?.alternate?.title,
        row.title,
      ) ?? row.title,
    subtitle: mergedTextField(
      locale,
      contentPrimary,
      bucket?.primary?.subtitle,
      bucket?.active?.subtitle,
      bucket?.alternate?.subtitle,
      row.subtitle,
    ),
    ctaLabel: mergedTextField(
      locale,
      contentPrimary,
      bucket?.primary?.ctaLabel,
      bucket?.active?.ctaLabel,
      bucket?.alternate?.ctaLabel,
      row.ctaLabel,
    ),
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
>(rows: T[], locale: ShopLocale, contentPrimary: ShopLocale = "fa") {
  return rows.map((r) => mapBannerForStorefront(r, locale, contentPrimary));
}