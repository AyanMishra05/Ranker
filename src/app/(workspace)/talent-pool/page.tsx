import Link from "next/link";
import { Compass } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ScreeningWorkflowPanel } from "@/components/jobs/screening-workflow-panel";
import { getCategorySummaries } from "@/lib/talent-pool";
import { PROTECTED_CHARACTERISTICS_NOTE } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function TalentPoolPage() {
  const categories = await getCategorySummaries();

  return (
    <div>
      <PageHeader
        title="Talent Pool"
        description="Upload resumes without a job description — Ranker classifies every candidate into a technical domain and ranks them within it."
      />

      <div className="p-6 md:p-8 space-y-8">
        <ScreeningWorkflowPanel />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Categories</h2>
            <p className="text-xs text-muted-foreground max-w-md text-right">{PROTECTED_CHARACTERISTICS_NOTE}</p>
          </div>

          {categories.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No categorized candidates yet"
              description="Upload resumes above and analyze them — each candidate will land in a category automatically."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => (
                <Link
                  key={cat.category}
                  href={`/talent-pool/${cat.category}`}
                  className="rounded-xl border bg-card p-4 space-y-3 hover:border-primary/40 hover:shadow-sm transition-all"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{cat.label}</p>
                    <span className="text-sm text-muted-foreground">{cat.count} candidate{cat.count !== 1 ? "s" : ""}</span>
                  </div>
                  <div className="space-y-1.5">
                    {cat.topCandidates.map((c, i) => (
                      <div key={c.id} className="flex items-center justify-between text-sm">
                        <span className="truncate text-muted-foreground">
                          {i + 1}. {c.name ?? "Unknown Candidate"}
                        </span>
                        <span className="font-medium tabular-nums">{Math.round(c.overallScore)}</span>
                      </div>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
