import { LocaleDate } from "@/components/ui/locale-date";
import { QuestionModeratePanel } from "@/components/admin/question-moderate-panel";
import { prisma } from "@/server/db/prisma";
import { t } from "@/lib/i18n";
import { getAdminRscI18n } from "@/lib/i18n/admin-server-i18n";

export default async function AdminQuestionsPage() {
  const { st, locale, money, qty, date } = await getAdminRscI18n();
  const items = await prisma.question.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { product: { select: { name: true } } },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{st("admin.content.questions.title")}</h1>
      <ul className="space-y-3 text-sm">
        {items.map((q) => (
          <li key={q.id} className="rounded border border-gray-200 bg-white p-3">
            <p className="font-medium">{q.product.name}</p>
            <p>
              {q.authorName}: {q.body}
            </p>
            <LocaleDate value={q.createdAt} withTime className="mt-1 block text-xs text-gray-500" />
            <QuestionModeratePanel questionId={q.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
