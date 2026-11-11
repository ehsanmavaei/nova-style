import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t("store.faq.title"),
};

export default async function FaqPage() {
  const items = await prisma.faq.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: "asc" },
  });
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold">{t("store.faq.title")}</h1>
      <dl className="space-y-4">
        {items.map((f) => (
          <div key={f.id} className="rounded-[var(--radius)] border border-gray-100 bg-white p-4">
            <dt className="font-semibold text-gray-900">{f.question}</dt>
            <dd className="mt-2 text-sm text-gray-700">{f.answer}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
