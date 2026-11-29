import { AdminFormPageSkeleton } from "@/components/storefront/storefront-page-skeletons";
import { loadAdminRequestI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminProductEditLoading() {
  await loadAdminRequestI18n();
  return <AdminFormPageSkeleton />;
}