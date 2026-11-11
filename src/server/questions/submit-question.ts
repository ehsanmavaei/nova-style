import { QuestionStatus } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

export async function submitProductQuestion(input: {
  productId: string;
  customerId?: string | null;
  authorName: string;
  body: string;
}) {
  const body = input.body.trim();
  const authorName = input.authorName.trim();
  if (body.length < 3) throw new Error("invalid_body");
  if (authorName.length < 2) throw new Error("invalid_author");
  const question = await prisma.question.create({
    data: {
      productId: input.productId,
      customerId: input.customerId ?? null,
      authorName,
      body,
      status: QuestionStatus.PENDING,
    },
  });
  return { id: question.id };
}
