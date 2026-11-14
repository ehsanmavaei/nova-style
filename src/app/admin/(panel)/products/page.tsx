import Link from "next/link";
import type { Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { mediaUrlFromKey } from "@/lib/media";
import { formatToman } from "@/lib/money/format-price";
import { formatCount } from "@/lib/money/format-count";
import { availableToSell } from "@/lib/inventory/availability";
import { ProductsListToolbar } from "@/components/admin/catalog/products-list-toolbar";
import { ProductStatusBadge } from "@/components/admin/catalog/product-status-badge";
import { ProductRowActions } from "@/components/admin/catalog/product-row-actions";
import { ProductsTablePagination } from "@/components/admin/catalog/products-table-pagination";

const PAGE_SIZE = 20;

type Props = {
  searchParams: Promise<{ q?: string; category?: string; status?: string; page?: string }>;
};

function parsePage(raw: string | undefined) {
  const n = Number(raw ?? "1");
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

export default async function AdminProductsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const categoryId = (sp.category ?? "").trim();
  const statusRaw = (sp.status ?? "").trim();
  const requestedPage = parsePage(sp.page);

  const statusValues = new Set<string>(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]);

  const where: Prisma.ProductWhereInput = {
    deletedAt: null,
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(categoryId ? { primaryCategoryId: categoryId } : {}),
    ...(statusValues.has(statusRaw) ? { status: statusRaw as ProductStatus } : {}),
  };

  const [total, categories] = await Promise.all([
    prisma.product.count({ where }),
    prisma.category.findMany({
      where: { deletedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const products = await prisma.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        primaryCategory: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: {
          where: { deletedAt: null, isActive: true },
          select: { price: true, onHand: true, reserved: true },
        },
      },
    });

  const queryForPagination = new URLSearchParams();
  if (q) queryForPagination.set("q", q);
  if (categoryId) queryForPagination.set("category", categoryId);
  if (statusRaw) queryForPagination.set("status", statusRaw);
  if (page > 1) queryForPagination.set("page", String(page));

  const rows = products.map((p) => {
    const prices = p.variants.map((v) => v.price);
    const minPrice = prices.length ? Math.min(...prices) : 0;
    const stock = p.variants.reduce(
      (sum, v) => sum + availableToSell(v.onHand, v.reserved),
      0,
    );
    return { product: p, minPrice, stock };
  });

  const hasFilters = Boolean(q || categoryId || statusRaw);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("catalog.products.title")}
        description={
          total > 0
            ? t("store.listing.count", { count: formatCount(total) })
            : undefined
        }
      />

      <ProductsListToolbar
        q={q}
        categoryId={categoryId}
        status={statusRaw}
        categories={categories}
      />

      {rows.length === 0 ? (
        <EmptyState
          title={hasFilters ? t("catalog.products.emptyFiltered") : t("catalog.products.empty")}
          description={hasFilters ? t("catalog.products.emptyFilteredHint") : undefined}
          action={
            hasFilters ? (
              <ButtonLink href="/admin/products" variant="secondary">
                {t("catalog.products.clearFilters")}
              </ButtonLink>
            ) : (
              <ButtonLink href="/admin/products/new">{t("catalog.products.new")}</ButtonLink>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <Table className="rounded-none shadow-none ring-0">
              <THead>
                <Tr>
                  <Th className="w-14"> </Th>
                  <Th>{t("catalog.products.name")}</Th>
                  <Th>{t("catalog.products.category")}</Th>
                  <Th>{t("catalog.products.price")}</Th>
                  <Th>{t("catalog.products.stock")}</Th>
                  <Th>{t("catalog.products.status")}</Th>
                  <Th className="w-12 text-center">
                    <span className="sr-only">{t("catalog.products.rowActions")}</span>
                  </Th>
                </Tr>
              </THead>
              <TBody>
                {rows.map(({ product: p, minPrice, stock }) => (
                  <Tr key={p.id}>
                    <Td>
                      {p.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={mediaUrlFromKey(p.images[0].keyThumb)}
                          alt=""
                          className="h-11 w-11 rounded-lg object-cover ring-1 ring-gray-100"
                        />
                      ) : (
                        <span className="inline-block h-11 w-11 rounded-lg bg-gray-100" aria-hidden />
                      )}
                    </Td>
                    <Td>
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="font-medium text-[var(--color-primary)] hover:underline"
                      >
                        {p.name}
                      </Link>
                      <div className="text-xs text-gray-500" dir="ltr">
                        {p.slug}
                      </div>
                    </Td>
                    <Td>{p.primaryCategory.name}</Td>
                    <Td>
                      {minPrice > 0 ? (
                        <>
                          {formatToman(minPrice)}{" "}
                          <span className="text-xs text-gray-500">{t("home.toman")}</span>
                        </>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </Td>
                    <Td>
                      <span className={stock <= 0 ? "text-red-700" : stock < 5 ? "text-amber-800" : ""}>
                        {formatCount(stock)}
                      </span>
                    </Td>
                    <Td>
                      <ProductStatusBadge status={p.status} />
                    </Td>
                    <Td className="text-center">
                      <ProductRowActions
                        productId={p.id}
                        slug={p.slug}
                        published={p.status === "PUBLISHED"}
                      />
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </div>
          <ProductsTablePagination page={page} totalPages={totalPages} baseQuery={queryForPagination} />
        </Card>
      )}
    </div>
  );
}
