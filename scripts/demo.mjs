import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function envFromDotenv(key) {
  const file = path.join(root, ".env");
  if (!existsSync(file)) return process.env[key];
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && m[1] === key) return m[2]?.replace(/^"|"$/g, "");
  }
  return process.env[key];
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: root,
      stdio: "inherit",
      shell: process.platform === "win32",
      env: { ...process.env, ...opts.env },
      ...opts,
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} exited ${code}`));
    });
  });
}

function waitHealth(url, timeoutMs = 120_000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const res = await fetch(`${url.replace(/\/$/, "")}/api/health`);
        if (res.ok) {
          resolve();
          return;
        }
      } catch {
        /* retry */
      }
      if (Date.now() - start > timeoutMs) {
        reject(new Error("app health timeout"));
        return;
      }
      setTimeout(tick, 800);
    };
    tick();
  });
}

function portBusy(port) {
  return new Promise((resolve) => {
    const s = net.createConnection({ host: "127.0.0.1", port });
    s.once("connect", () => {
      s.end();
      resolve(true);
    });
    s.once("error", () => resolve(false));
  });
}

const appUrl = envFromDotenv("APP_URL") ?? "http://localhost:3000";
const adminPhone = envFromDotenv("ADMIN_PHONE") ?? "09120000000";
const adminPassword = envFromDotenv("ADMIN_PASSWORD") ?? "ChangeMe123!";
const port = Number(new URL(appUrl).port || 3000);

if (await portBusy(port)) {
  console.error(`Port ${port} is in use. Stop the other process and run npm run demo again.`);
  process.exit(1);
}

await run("node", ["./scripts/services-up.mjs"]);
await run("npx", ["prisma", "migrate", "deploy"]);
await run("npx", ["prisma", "db", "seed"]);

console.log("");
console.log("=== Demo ready ===");
console.log(`Shop:        ${appUrl}`);
console.log(`Admin:       ${appUrl.replace(/\/$/, "")}/admin/login`);
console.log(`Admin login: ${adminPhone} / ${adminPassword}`);
console.log("Customer OTP: request code on /login — with SMS_PROVIDER=dev the OTP prints in this terminal (web + worker output).");
console.log("Tour:         see TESTING.md");
console.log("==================");
console.log("");

const devAll = spawn("npm", ["run", "dev:all"], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: process.env,
});

void waitHealth(appUrl).then(() => {
  console.log(`[demo] App responding at ${appUrl}`);
});

devAll.on("exit", (code) => {
  process.exit(code ?? 0);
});
