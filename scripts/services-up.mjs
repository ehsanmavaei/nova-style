import { spawn, spawnSync } from "node:child_process";
import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pgData = path.join(root, ".local", "pgdata");
const pgCtl = path.join(root, ".local", "pgsql", "pgsql", "bin", "pg_ctl.exe");
const pgLog = path.join(pgData, "postgres-services.log");
const stalePid = path.join(pgData, "postmaster.pid");
const redisExe = path.join(root, ".local", "redis", "redis-server.exe");
const redisConf = path.join(root, ".local", "redis", "redis.windows.conf");
const redisPid = path.join(root, ".local", "redis", "redis-server.pid");

function waitPort(host, port, label, timeoutMs = 60_000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const sock = net.createConnection({ host, port });
      sock.once("connect", () => {
        sock.end();
        resolve(true);
      });
      sock.once("error", () => {
        sock.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`${label} not ready on ${host}:${port} after ${timeoutMs}ms`));
          return;
        }
        setTimeout(tick, 400);
      });
    };
    tick();
  });
}

async function pgReady() {
  const localPsql = path.join(root, ".local", "pgsql", "pgsql", "bin", "psql.exe");
  const psql = existsSync(localPsql) ? localPsql : "psql";
  const start = Date.now();
  while (Date.now() - start < 60_000) {
    const r = spawnSync(
      psql,
      ["-h", "127.0.0.1", "-p", "5432", "-U", "shop", "-d", "shop", "-c", "SELECT 1"],
      {
        env: { ...process.env, PGPASSWORD: "shop" },
        stdio: "ignore",
        windowsHide: true,
      },
    );
    if (r.status === 0) return;
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error("Postgres did not accept connections");
}

function pgStatusRunning() {
  const r = spawnSync(pgCtl, ["status", "-D", pgData], { encoding: "utf8", windowsHide: true });
  return r.status === 0 && /server is running/i.test(r.stdout ?? "");
}

async function startPostgres() {
  if (!existsSync(pgCtl)) {
    throw new Error(`pg_ctl not found at ${pgCtl}`);
  }
  if (pgStatusRunning()) {
    console.log("postgres: already running");
    await pgReady();
    return;
  }
  if (existsSync(stalePid)) {
    const stop = spawnSync(pgCtl, ["stop", "-D", pgData, "-m", "fast"], {
      stdio: "ignore",
      windowsHide: true,
    });
    if (stop.status !== 0) {
      try {
        unlinkSync(stalePid);
        console.log("postgres: removed stale postmaster.pid");
      } catch {
        /* ignore */
      }
    }
  }
  const start = spawnSync(pgCtl, ["start", "-D", pgData, "-l", pgLog, "-w"], {
    encoding: "utf8",
    windowsHide: true,
  });
  if (start.status !== 0) {
    throw new Error(`pg_ctl start failed: ${start.stderr || start.stdout}`);
  }
  await pgReady();
  console.log("postgres: ready");
}

async function startRedis() {
  if (!existsSync(redisExe)) {
    throw new Error(`redis-server not found at ${redisExe}`);
  }
  try {
    await waitPort("127.0.0.1", 6379, "redis", 2_000);
    console.log("redis: already running");
    return;
  } catch {
    /* not up */
  }
  const child = spawn(redisExe, [redisConf], {
    cwd: path.dirname(redisExe),
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });
  child.unref();
  if (child.pid) {
    try {
      writeFileSync(redisPid, String(child.pid));
    } catch {
      /* ignore */
    }
  }
  await waitPort("127.0.0.1", 6379, "redis", 30_000);
  console.log("redis: ready");
}

async function waitRemoteOnly() {
  await waitPort("127.0.0.1", 6379, "redis", 60_000);
  await waitPort("127.0.0.1", 5432, "postgres", 60_000);
  await pgReady();
  console.log("services: all ready (CI/remote)");
}

if (process.env.CI === "1" || process.env.SKIP_LOCAL_SERVICES === "1") {
  await waitRemoteOnly();
} else {
  await startRedis();
  await startPostgres();
  console.log("services: all ready");
}
