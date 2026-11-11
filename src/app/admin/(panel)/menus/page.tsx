import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

export default async function AdminMenusPage() {
  const menus = await prisma.menu.findMany({
    orderBy: { name: "asc" },
    include: {
      items: {
        where: { parentId: null },
        orderBy: { sortOrder: "asc" },
        include: { children: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("admin.content.menus.title")}</h1>
      <p className="text-sm text-gray-600">{t("admin.content.menus.hint")}</p>
      <ul className="space-y-4 text-sm">
        {menus.map((m) => (
          <li key={m.id} className="rounded border border-gray-200 bg-white p-3">
            <p className="font-semibold">
              {m.name} ({m.location})
            </p>
            <ul className="mt-2 space-y-1 ps-3">
              {m.items.map((item) => (
                <li key={item.id}>
                  {item.label} → {item.href}
                  {item.children.length > 0 && (
                    <ul className="ps-3 text-gray-600">
                      {item.children.map((c) => (
                        <li key={c.id}>
                          {c.label} → {c.href}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
