import { execSync } from "node:child_process";

function run(cmd: string): void {
  execSync(cmd, { stdio: "inherit", cwd: process.cwd(), env: process.env });
}

export default function globalSetup(): void {
  if (process.env.E2E_SKIP_GLOBAL_SEED === "1") return;
  run("npx prisma db seed");
  run("npx tsx prisma/seed-starter.ts");
  run("npx tsx e2e/reset-starter-inventory.ts");
  run("npx tsx e2e/reset-default-locale.ts");
}