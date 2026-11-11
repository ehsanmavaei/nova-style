import { prisma } from "@/server/db/prisma";

export type StoreTheme = {
  primaryColor: string;
  accentColor: string;
  radius: string;
};

let cached: { theme: StoreTheme; at: number } | null = null;
const TTL_MS = 60_000;

const fallback: StoreTheme = {
  primaryColor: "#2563eb",
  accentColor: "#0d9488",
  radius: "0.75rem",
};

export async function getStoreTheme(): Promise<StoreTheme> {
  const now = Date.now();
  if (cached && now - cached.at < TTL_MS) {
    return cached.theme;
  }
  try {
    const row = await prisma.storeSettings.findUnique({ where: { id: 1 } });
    if (!row) {
      return fallback;
    }
    const theme: StoreTheme = {
      primaryColor: row.primaryColor,
      accentColor: row.accentColor,
      radius: row.radius,
    };
    cached = { theme, at: now };
    return theme;
  } catch {
    return fallback;
  }
}

export function clearStoreThemeCache(): void {
  cached = null;
}
