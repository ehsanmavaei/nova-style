import { AdminI18nGate } from "@/components/admin/admin-i18n-gate";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { bootstrapAdminRequestI18n } from "@/lib/i18n/request-store";

export default async function AdminAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminI18nGate>
      <AdminAuthChrome>{children}</AdminAuthChrome>
    </AdminI18nGate>
  );
}

async function AdminAuthChrome({ children }: { children: React.ReactNode }) {
  const { locale, messages } = await bootstrapAdminRequestI18n();
  return (
    <LocaleProvider locale={locale} messages={messages}>
      <div className="flex min-h-dvh items-center justify-center bg-gray-50 px-4 py-8">{children}</div>
    </LocaleProvider>
  );
}
