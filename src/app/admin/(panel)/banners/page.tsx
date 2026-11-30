import { prisma } from "@/server/db/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { BannersAdminPanel, type BannerRow } from "@/components/admin/banners/banners-admin-panel";
import type { MenuLinkOption } from "@/components/admin/menus/menus-admin-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminBannersPage() {
  await loadAdminRequestI18n();
  const [banners, categories, pages] = await Promise.all([
    prisma.banner.findMany({
      orderBy: [{ placement: "asc" }, { sortOrder: "asc" }],
      include: { translations: true },
    }),
    prisma.category.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { name: true, slug: true },
    }),
    prisma.page.findMany({
      where: { isPublished: true },
      orderBy: { title: "asc" },
      select: { title: true, slug: true },
    }),
  ]);

  const linkOptions: MenuLinkOption[] = [
    ...categories.map((c) => ({
      value: `/c/${c.slug}`,
      label: `${c.name} (/c/${c.slug})`,
      group: "category" as const,
    })),
    ...pages.map((p) => ({
      value: `/page/${p.slug}`,
      label: `${p.title} (/page/${p.slug})`,
      group: "page" as const,
    })),
  ];

  const initialBanners: BannerRow[] = banners.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    ctaLabel: b.ctaLabel,
    imageKey: b.imageKey,
    mobileImageKey: b.mobileImageKey,
    link: b.link,
    placement: b.placement,
    isActive: b.isActive,
    sortOrder: b.sortOrder,
    startsAt: b.startsAt?.toISOString() ?? null,
    endsAt: b.endsAt?.toISOString() ?? null,
    translations: b.translations,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.content.banners.title" descriptionKey="admin.content.banners.description" />
      <BannersAdminPanel initialBanners={initialBanners} linkOptions={linkOptions} />
    </div>
  );
}