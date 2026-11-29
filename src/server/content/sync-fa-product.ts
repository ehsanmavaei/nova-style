import { prisma } from "@/server/db/prisma";
import { upsertProductFaTranslationDb } from "./sync-fa";

export type ProductFaSource = {
  id: string;
  name: string;
  shortDescription: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  normalizedName: string;
};

/** Keep FA translation row in sync when admin writes legacy base columns (Phase 7). */
export async function upsertProductFaTranslation(product: ProductFaSource) {
  await upsertProductFaTranslationDb(prisma, product);
}