import { prisma } from "@/server/db/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { MenusAdminPanel, type MenuItemRow, type MenuLinkOption } from "@/components/admin/menus/menus-admin-panel";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

function mapItem(
  item: {
    id: string;
    label: string;
    href: string;
    parentId: string | null;
    sortOrder: number;
    isActive: boolean;
    children: Array<{
      id: string;
      label: string;
      href: string;
      parentId: string | null;
      sortOrder: number;
      isActive: boolean;
    }>;
  },
): MenuItemRow {
  return {
    id: item.id,
    label: item.label,
    href: item.href,
    parentId: item.parentId,
    sortOrder: item.sortOrder,
    isActive: item.isActive,
    children: item.children.map((c) => ({ ...c, children: [] })),
  };
}

export default async function AdminMenusPage() {
  await loadAdminRequestI18n();
  const [menus, categories, pages] = await Promise.all([
    prisma.menu.findMany({
      orderBy: { location: "asc" },
      include: {
        items: {
          where: { parentId: null },
          orderBy: { sortOrder: "asc" },
          include: { children: { orderBy: { sortOrder: "asc" } } },
        },
      },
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

  const sortedMenus = [...menus].sort((a, b) => {
    const order = { HEADER: 0, FOOTER: 1 };
    return order[a.location] - order[b.location];
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader titleKey="admin.content.menus.title" descriptionKey="admin.content.menus.description" />
      <MenusAdminPanel
        linkOptions={linkOptions}
        initialMenus={sortedMenus.map((m) => ({
          id: m.id,
          name: m.name,
          location: m.location as "HEADER" | "FOOTER",
          items: m.items.map(mapItem),
        }))}
      />
    </div>
  );
}