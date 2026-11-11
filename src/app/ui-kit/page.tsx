import { Card, ToastProvider } from "@/components/ui";
import { t } from "@/lib/i18n";
import { UiKitDemo } from "./ui-kit-demo";

export default function UiKitPage() {
  return (
    <ToastProvider>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("uiKit.title")}</h1>
          <p className="mt-2 text-sm text-gray-600">{t("uiKit.subtitle")}</p>
        </div>
        <Card>
          <UiKitDemo />
        </Card>
      </main>
    </ToastProvider>
  );
}
