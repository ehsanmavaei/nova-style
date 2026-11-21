import { Link } from "@/i18n/navigation";
import { StorefrontImage } from "@/components/storefront/storefront-image";
import { getCurrentCustomer } from "@/server/auth/get-customer";
import { prisma } from "@/server/db/prisma";
import { mediaUrlFromKey } from "@/lib/media";
import { formatToman } from "@/lib/money/format-price";
import { t } from "@/lib/i18n";

export default async function AccountWishlistPage() {
  const customer = await getCurrentCustomer();
  if (!customer) return null;
  const items = await prisma.wishlistItem.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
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
            return (
              <li key={row.id} className="flex gap-3 rounded border border-gray-200 p-3 text-sm">
                {img && (
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded bg-gray-100">
                    <StorefrontImage src={mediaUrlFromKey(img.keyThumb)} alt={row.product.name} fill className="object-cover" sizes="80px" />
                  </div>
                )}
                <div>
                  <Link href={`/p/${row.product.slug}`} className="font-medium text-[var(--color-primary)]">
                    {row.product.name}
                  </Link>
                  {row.variant && <p className="text-gray-600">{row.variant.sku}</p>}
                  {row.variant && <p>{formatToman(row.variant.price)}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
