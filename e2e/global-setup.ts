import { execSync } from "node:child_process";

export default function globalSetup(): void {
  if (process.env.E2E_SKIP_GLOBAL_SEED === "1") return;
  execSync("npx prisma db seed", { stdio: "inherit", cwd: process.cwd(), env: process.env });
}
