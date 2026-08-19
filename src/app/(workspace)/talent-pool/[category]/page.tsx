import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { CategoryCandidatesTable } from "@/components/candidates/category-candidates-table";
import { TECH_CATEGORIES, TECH_CATEGORY_META, type TechCategoryKey } from "@/lib/categorization/category-taxonomy";
import { db } from "@/lib/db";

export default async function TalentPoolCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!TECH_CATEGORIES.includes(category as TechCategoryKey)) notFound();

  const key = category as TechCategoryKey;
  const count = await db.candidateCategory.count({ where: { primaryCategory: key } });

  return (
    <div>
      <PageHeader
        title={TECH_CATEGORY_META[key].label}
        description={`${count} candidate${count !== 1 ? "s" : ""} classified into this category, ranked by category fit.`}
        actions={
          <Link href="/talent-pool" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            All Categories
          </Link>
        }
      />
      <div className="p-6 md:p-8">
        <CategoryCandidatesTable category={key} />
      </div>
    </div>
  );
}
