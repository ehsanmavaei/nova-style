import { expect, test } from "@playwright/test";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const compareDir = path.join("e2e", "screenshots", "compare");

test.describe("home visual", () => {
  test("desktop 1440 screenshot", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/fa");
    await expect(page.getByTestId("storefront-home")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("home-section-categories")).toBeVisible({ timeout: 30_000 });
    mkdirSync(compareDir, { recursive: true });
    const out = path.join(compareDir, "home-1440.png");
    await page.screenshot({ path: out, fullPage: true });
    const ref = path.join("reference", "1.webp");
    if (existsSync(ref)) copyFileSync(ref, path.join(compareDir, "ref-1-desktop.webp"));
    const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollW).toBeLessThanOrEqual(1440);
  });

  test("mobile 375 screenshot", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/fa");
    await expect(page.getByTestId("storefront-home")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("home-section-categories")).toBeVisible({ timeout: 30_000 });
    mkdirSync(compareDir, { recursive: true });
    const out = path.join(compareDir, "home-375.png");
    await page.screenshot({ path: out, fullPage: true });
    const ref = path.join("reference", "6.webp");
    if (existsSync(ref)) copyFileSync(ref, path.join(compareDir, "ref-6-mobile.webp"));
    const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollW).toBeLessThanOrEqual(375);
    execSync("node scripts/nova-compare-home.mjs", { cwd: process.cwd(), stdio: "inherit" });
  });
});
