import { describe, expect, it } from "vitest";
import { productPublicPath } from "@/lib/catalog/slug";
import { recordProductSlugRedirect, resolveSlugRedirect } from "@/server/catalog/slug-redirect";
import { prisma } from "@/server/db/prisma";

describe("slug redirect chain", () => {
  it("single hop from old product path to new", async () => {
    const oldSlug = `hop-old-${Date.now()}`;
    const newSlug = `hop-new-${Date.now()}`;
    await recordProductSlugRedirect(oldSlug, newSlug);
    const target = await resolveSlugRedirect(productPublicPath(oldSlug));
    expect(target).toBe(productPublicPath(newSlug));
    const chain = await resolveSlugRedirect(target!);
    expect(chain).toBeNull();
    await prisma.slugRedirect.delete({ where: { fromPath: productPublicPath(oldSlug) } });
  });
});