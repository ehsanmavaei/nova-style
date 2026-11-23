import { expect, test } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const compareDir = path.join("e2e", "screenshots", "compare");

test.describe("home section compares", () => {
  test("capture footer, trust, full mobile", async ({ page }) => {
    mkdirSync(compareDir, { recursive: true });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/fa", { waitUntil: "networkidle" });
    const trustHeading = page.getByRole("heading", { name: "چرا از نوا استایل خرید کنیم؟" });
    if ((await trustHeading.count()) > 0) {
      await trustHeading.first().scrollIntoViewIfNeeded();
      const trust = page.locator("section").filter({ hasText: "چرا از نوا استایل خرید کنیم؟" }).first();
      await trust.screenshot({ path: path.join(compareDir, "crop-trust-built.png") });
    }

    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.locator("footer").screenshot({ path: path.join(compareDir, "crop-footer-built.png") });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/fa", { waitUntil: "networkidle" });
    await expect(page.getByTestId("storefront-home")).toBeVisible({ timeout: 30_000 });
    const categories = page.getByTestId("home-section-categories");
    await categories.scrollIntoViewIfNeeded();
    await expect(categories).toBeVisible({ timeout: 30_000 });
    await page.screenshot({ path: path.join(compareDir, "home-375-full.png"), fullPage: true });

    if (process.env.CI === "1") return;

    execSync("node scripts/nova-compare-sections.mjs", { cwd: process.cwd(), stdio: "inherit" });
    execSync("node scripts/nova-compare-bundle.mjs", { cwd: process.cwd(), stdio: "inherit" });
  });
});
