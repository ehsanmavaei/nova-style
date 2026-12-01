import { Link } from "@/i18n/navigation";
import { StorefrontImage } from "@/components/storefront/storefront-image";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { groupProductTranslations, localizeProductText } from "@/server/content/product";
import { bindRequestI18nFromParam } from "@/lib/i18n/locale-param";
import { prisma } from "@/server/db/prisma";
import { mediaUrlFromKey } from "@/lib/media";
import { groupTranslationsByParent, mergedTextField } from "@/server/content/entity-merge";
import { translationLocalesForQuery } from "@/server/content/translation-locales";
import { getContentPrimaryLocale } from "@/server/settings/locale-mode";
import { t, money } from "@/lib/i18n";

type Props = { params: Promise<{ locale: string }> };

export default async function AccountWishlistPage({ params }: Props) {
  const locale = bindRequestI18nFromParam((await params).locale);
  const customer = await getCurrentCustomer();
  if (!customer) return null;
  const contentPrimary = await getContentPrimaryLocale();
  const items = await prisma.wishlistItem.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          translations: { where: { locale: { in: translationLocalesForQuery(locale, contentPrimary) } } },
          images: {
            orderBy: { sortOrder: "asc" },
            take: 1,
            include: {
              translations: { where: { locale: { in: translationLocalesForQuery(locale, contentPrimary) } } },
            },
          },
        },
      },
      variant: true,
    },
  });

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("account.wishlist.title")}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-600">{t("account.wishlist.empty")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((row) => {
            const img = row.product.images[0];
            const trans = groupProductTranslations(
              row.product.translations.map((tr) => ({ ...tr, productId: row.product.id })),
              locale,
              contentPrimary,
            );
            const text = localizeProductText(
              row.product.slug,
              locale,
              trans.get(row.product.id),
              row.product,
              contentPrimary,
            );
            let imageAlt = text.name;
            if (img) {
              const bucket = groupTranslationsByParent(
                img.translations.map((tr) => ({ ...tr, imageId: img.id })),
                "imageId",
                locale,
                contentPrimary,
              ).get(img.id);
              imageAlt =
                mergedTextField(
                  locale,
                  contentPrimary,
                  bucket?.primary?.alt,
                  bucket?.active?.alt,
                  bucket?.alternate?.alt,
                  img.alt,
                ) || text.name;
            }
            return (
              <li key={row.id} className="flex gap-3 rounded border border-gray-200 p-3 text-sm">
                {img && (
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded bg-gray-100">
                    <StorefrontImage src={mediaUrlFromKey(img.keyThumb)} alt={imageAlt} fill className="object-cover" sizes="80px" />
                  </div>
                )}
                <div>
                  <Link href={`/p/${text.storefrontSlug}`} className="font-medium text-[var(--color-primary)]">
                    {text.name}
                  </Link>
                  {row.variant && <p className="text-gray-600">{row.variant.sku}</p>}
                  {row.variant && <p>{money(row.variant.price)}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
