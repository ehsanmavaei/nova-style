import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "@playwright/test";

function envFromDotenv(key: string): string | undefined {
  const file = path.join(process.cwd(), ".env");
  if (!existsSync(file)) return process.env[key];
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && m[1] === key) return m[2]?.replace(/^"|"$/g, "");
  }
  return process.env[key];
}

const adminPhone = envFromDotenv("ADMIN_PHONE") ?? "09120000000";
const adminPassword = envFromDotenv("ADMIN_PASSWORD") ?? "ChangeMe123!";
if (adminPassword) process.env.ADMIN_PASSWORD = adminPassword;
if (adminPhone) process.env.ADMIN_PHONE = adminPhone;
process.env.E2E_OTP_ENABLED = "1";
process.env.E2E_OTP_CODE = process.env.E2E_OTP_CODE ?? "246810";

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: process.env.CI ? 2 : 1,
  timeout: 120_000,
  webServer: {
    command: "npm run start:prod-stack",
    url: "http://127.0.0.1:3000/api/health",
    timeout: 120_000,
    reuseExistingServer: Boolean(process.env.PW_REUSE_SERVER),
    env: {
      E2E_OTP_ENABLED: "1",
      E2E_OTP_CODE: "246810",
      ADMIN_PHONE: adminPhone,
      ADMIN_PASSWORD: adminPassword,
      DATABASE_URL: envFromDotenv("DATABASE_URL") ?? process.env.DATABASE_URL ?? "",
      REDIS_URL: envFromDotenv("REDIS_URL") ?? process.env.REDIS_URL ?? "",
      SESSION_SECRET: envFromDotenv("SESSION_SECRET") ?? process.env.SESSION_SECRET ?? "",
      WEBHOOK_ENCRYPTION_KEY:
        envFromDotenv("WEBHOOK_ENCRYPTION_KEY") ?? process.env.WEBHOOK_ENCRYPTION_KEY ?? "",
      PORT: "3000",
      NODE_ENV: "production",
      NEXT_DIST_DIR: ".next",
    },
  },
  use: {
    baseURL: process.env.APP_URL ?? "http://127.0.0.1:3000",
    extraHTTPHeaders: {
      Origin: process.env.APP_URL ?? "http://127.0.0.1:3000",
    },
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    ...(process.env.CI === "1"
      ? {}
      : process.platform === "win32"
        ? { channel: "msedge" as const }
        : {}),
  },
  projects: [
    { name: "mobile-edge" },
    {
      name: "desktop-edge",
      testMatch: /home-visual\.spec\.ts/,
      use: { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
    },
  ],
});
