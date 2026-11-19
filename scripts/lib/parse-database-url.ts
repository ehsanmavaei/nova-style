export type DatabaseConnectionInfo = {
  host: string;
  port: string;
  database: string;
  user: string;
  schema: string;
};

export function parseDatabaseUrl(url: string): DatabaseConnectionInfo {
  const trimmed = url.trim();
  const normalized = trimmed.replace(/^postgres(ql)?:\/\//, "http://");
  const parsed = new URL(normalized);
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, "").split("?")[0] ?? "");
  const params = new URLSearchParams(parsed.search);
  return {
    host: parsed.hostname || "unknown",
    port: parsed.port || "5432",
    database: database || "unknown",
    user: decodeURIComponent(parsed.username || "unknown"),
    schema: params.get("schema") ?? "public",
  };
}

export function formatDatabaseTarget(info: DatabaseConnectionInfo): string {
  return `${info.host}:${info.port}/${info.database} (schema=${info.schema}, user=${info.user})`;
}