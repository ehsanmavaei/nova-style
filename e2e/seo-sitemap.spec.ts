import { expect, test } from "@playwright/test";
import { STARTER_PRIMARY_SLUG } from "./helpers/catalog";

function extractLocUrls(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
}

function pathFromAbsolute(url: string): string {
  return new URL(url).pathname;
}

test.describe("Phase 8 SEO sitemap crawl", () => {
  test("sitemap entries return 200 with correct lang and no redirect", async ({ request, page }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.ok()).toBeTruthy();
    const xml = await res.text();
    expect(xml).toContain("xhtml:link");

    const urls = extractLocUrls(xml);
    expect(urls.length).toBeGreaterThan(10);

    const sample = [
      ...urls.filter((u) => u.includes(`/fa/p/${STARTER_PRIMARY_SLUG}`)).slice(0, 1),
      ...urls.filter((u) => u.includes("/en/p/")).slice(0, 1),
      ...urls.filter((u) => u.includes("/fa/")).slice(0, 2),
    ].filter((u, i, arr) => arr.indexOf(u) === i);

    for (const abs of sample.length ? sample : urls.slice(0, 12)) {
      const pathname = pathFromAbsolute(abs);
      const got = await request.get(pathname, { maxRedirects: 0 });
      expect(got.status(), pathname).toBe(200);
      await page.goto(pathname, { waitUntil: "domcontentloaded" });
      const locale = pathname.startsWith("/en") ? "en" : "fa";
      const dir = locale === "en" ? "ltr" : "rtl";
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
    }
  });
});