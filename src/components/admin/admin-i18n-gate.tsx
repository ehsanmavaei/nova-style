import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

/** Ensures admin request i18n is bound in the same RSC segment tree as panel pages. */
export async function AdminI18nGate({ children }: { children: React.ReactNode }) {
  await loadAdminRequestI18n();
  return children;
}