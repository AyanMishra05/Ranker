import { db } from "@/lib/db";
import { TECH_CATEGORY_META, type TechCategoryKey } from "@/lib/categorization/category-taxonomy";

export interface CategorySummary {
  category: TechCategoryKey;
  label: string;
  count: number;
  topCandidates: { id: string; name: string | null; overallScore: number }[];
}

export async function getCategorySummaries(): Promise<CategorySummary[]> {
  const grouped = await db.candidateCategory.groupBy({
    by: ["primaryCategory"],
    _count: { _all: true },
  });

  const categories = await Promise.all(
    grouped.map(async (g): Promise<CategorySummary> => {
      const top = await db.candidate.findMany({
        where: { category: { primaryCategory: g.primaryCategory } },
        include: { categoryScore: { select: { overallScore: true } } },
        orderBy: { categoryScore: { overallScore: "desc" } },
        take: 3,
      });

      return {
        category: g.primaryCategory as TechCategoryKey,
        label: TECH_CATEGORY_META[g.primaryCategory as TechCategoryKey].label,
        count: g._count._all,
        topCandidates: top.map((c) => ({
          id: c.id,
          name: c.name,
          overallScore: c.categoryScore?.overallScore ?? 0,
        })),
      };
    }),
  );

  categories.sort((a, b) => b.count - a.count);
  return categories;
}
