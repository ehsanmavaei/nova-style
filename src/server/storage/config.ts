import path from "node:path";
export { mediaUrlFromKey } from "@/lib/media";

export function getStorageRoot(): string {
  const raw = process.env.STORAGE_PATH?.trim() || "./storage";
  return path.isAbsolute(raw) ? raw : path.join(process.cwd(), raw);
}
