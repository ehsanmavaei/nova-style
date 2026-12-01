import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/server/db/prisma";
import { syncPageEnTranslation } from "@/server/content/sync-en";
import { upsertPageFaTranslation } from "@/server/content/sync-fa";
import { loadCmsPageById } from "@/server/storefront/load-cms-page";
import { invalidateLocaleModeCaches, getLocaleModeSnapshot } from "@/server/settings/locale-mode";
import { restoreStoreBothFa, setStoreLocaleMode } from "./helpers/single-locale-store";

describe.sequential("locale mode transitions with real content", () => {
  const slug = `mode-tr-${Date.now()}`;
  let pageId: string;
  const faTitle = `صفحه ${slug}`;
  const enTitle = `Page ${slug}`;

  afterAll(async () => {
    if (pageId) await prisma.page.delete({ where: { id: pageId } }).catch(() => undefined);
    await restoreStoreBothFa();
  });

  it("seed bilingual page", async () => {
    const page = await prisma.$transaction(async (tx) => {
      const row = await tx.page.create({
        data: { title: faTitle, body: "FA body", slug, isPublished: true },
      });
      await upsertPageFaTranslation(tx, row);
      await syncPageEnTranslation(tx, row.id, { title: enTitle, body: "EN body" });
      return row;
    });
    pageId = page.id;
    const enView = await loadCmsPageById(pageId, "en");
    expect(enView?.title).toBe(enTitle);
    const faView = await loadCmsPageById(pageId, "fa");
    expect(faView?.title).toBe(faTitle);
  });

  it("BOTH -> FA_ONLY hides EN on storefront read but keeps row", async () => {
    await setStoreLocaleMode("FA_ONLY");
    const enView = await loadCmsPageById(pageId, "en");
    expect(enView?.title).toBe(faTitle);
    const enRow = await prisma.pageTranslation.findUnique({
      where: { pageId_locale: { pageId, locale: "en" } },
    });
    expect(enRow?.title).toBe(enTitle);
  });

  it("FA_ONLY -> BOTH restores EN text", async () => {
    await setStoreLocaleMode("BOTH");
    invalidateLocaleModeCaches();
    const enView = await loadCmsPageById(pageId, "en");
    expect(enView?.title).toBe(enTitle);
  });

  it("BOTH -> EN_ONLY uses EN primary; FA row remains", async () => {
    await setStoreLocaleMode("EN_ONLY");
    const faView = await loadCmsPageById(pageId, "fa");
    expect(faView?.title).toBe(enTitle);
    const faRow = await prisma.pageTranslation.findUnique({
      where: { pageId_locale: { pageId, locale: "fa" } },
    });
    expect(faRow?.title).toBe(faTitle);
    const { mode, enabled } = await getLocaleModeSnapshot();
    expect(mode).toBe("EN_ONLY");
    expect(enabled).toEqual(["en"]);
  });

  it("EN_ONLY -> BOTH restores FA storefront text", async () => {
    await setStoreLocaleMode("BOTH");
    invalidateLocaleModeCaches();
    const faView = await loadCmsPageById(pageId, "fa");
    expect(faView?.title).toBe(faTitle);
  });
});