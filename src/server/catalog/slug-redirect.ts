import { productPublicPath, shouldRecordSlugRedirect } from "@/lib/catalog/slug";
import { prisma } from "@/server/db/prisma";

export async function recordProductSlugRedirect(oldSlug: string, newSlug: string): Promise<void> {
  if (!shouldRecordSlugRedirect(oldSlug, newSlug)) {
    return;
  }
  const fromPath = productPublicPath(oldSlug);
  const toPath = productPublicPath(newSlug);
  await prisma.slugRedirect.upsert({
    where: { fromPath },
    create: { fromPath, toPath },
    update: { toPath },
  });
}

export async function resolveSlugRedirect(pathname: string): Promise<string | null> {
  const row = await prisma.slugRedirect.findUnique({ where: { fromPath: pathname } });
  return row?.toPath ?? null;
}
