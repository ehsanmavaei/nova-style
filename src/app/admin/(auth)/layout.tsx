import { LocaleProvider } from "@/components/i18n/locale-provider";
import { bootstrapRequestI18n } from "@/lib/i18n/request-store";

export default async function AdminAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, messages } = await bootstrapRequestI18n();
  return (
    <LocaleProvider locale={locale} messages={messages}>
      <div className="flex min-h-dvh items-center justify-center bg-gray-50 px-4 py-8">
        {children}
      </div>
    </LocaleProvider>
  );
}
