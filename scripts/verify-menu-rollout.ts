import { MenuLocation } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { loadStoreShellData } from "@/server/storefront/nav";

async function main() {
  process.env.VITEST = "true";
  const contact = await prisma.menuItem.findFirst({ where: { label: "تماس با ما", href: "/page/contact" } });
  const pants = await prisma.menuItem.findFirst({ where: { label: "شلوار زنانه", href: "/c/pants" } });
  const jacket = await prisma.menuItem.findFirst({ where: { label: "مانتو و شومیز", href: "/c/jacket" } });
  const guide = await prisma.menuItem.findFirst({
    where: { label: "راهنمای خرید", href: "/page/shopping-guide" },
  });
  const pages = await prisma.page.count({ where: { slug: { in: ["contact", "shopping-guide", "product-report"] } } });
  const column = await prisma.$queryRaw<{ ok: boolean }[]>`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'MenuItem' AND column_name = 'isActive'
    ) AS ok
  `;
  const shell = await loadStoreShellData();
  const headerMenu = await prisma.menu.findFirst({
    where: { location: MenuLocation.HEADER },
    include: { items: { where: { parentId: null, isActive: true }, orderBy: { sortOrder: "asc" } } },
  });
  console.log(
    JSON.stringify({
      isActiveColumn: column[0]?.ok === true,
      pagesOk: pages === 3,
      contact: !!contact,
      pants: !!pants,
      jacket: !!jacket,
      guide: !!guide,
      headerDbCount: headerMenu?.items.length ?? 0,
      headerNavCount: shell.headerLinks.length,
    }),
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });