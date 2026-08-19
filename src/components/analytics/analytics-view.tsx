"use client";

import useSWR from "swr";
import { AlertTriangle, FileStack, Users, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { BarList } from "@/components/analytics/bar-list";
import { fetcher } from "@/lib/fetcher";
import { RECOMMENDATION_META } from "@/lib/constants";

interface AnalyticsData {
  totalResumes: number;
  resumeStatusCounts: Record<string, number>;
  totalCandidates: number;
  averageScore: number;
  recommendationCounts: Record<string, number>;
  experienceDistribution: { label: string; count: number }[];
  mostCommonSkills: { skill: string; count: number }[];
  skillAvailability: { skill: string; type: string; percent: number }[];
  missingSkills: { skill: string; type: string; percent: number }[];
}

const RECOMMENDATION_BAR_COLORS: Record<string, string> = {
  STRONG_MATCH: "bg-emerald-500",
  GOOD_MATCH: "bg-emerald-400",
  POTENTIAL_MATCH: "bg-amber-400",
  WEAK_MATCH: "bg-orange-400",
  NOT_A_MATCH: "bg-red-400",
};

export function AnalyticsView({ jobId }: { jobId?: string }) {
  const { data, isLoading } = useSWR<AnalyticsData>(`/api/analytics${jobId ? `?jobId=${jobId}` : ""}`, fetcher);

  if (isLoading || !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (data.totalCandidates === 0) {
    return (
      <EmptyState
        icon={FileStack}
        title="No analytics yet"
        description="Screen some resumes for this job to see score distributions and skill coverage."
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Resumes" value={data.totalResumes} icon={FileStack} />
        <StatCard label="Candidates Scored" value={data.totalCandidates} icon={Users} />
        <StatCard label="Average Match Score" value={data.averageScore} icon={TrendingUp} />
        <StatCard
          label="Missing Skills Flagged"
          value={data.missingSkills.length}
          icon={AlertTriangle}
          hint="Must-have skills with low coverage"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border p-5">
          <h3 className="font-medium">Recommendation Breakdown</h3>
          <BarList
            items={Object.entries(data.recommendationCounts).map(([key, count]) => ({
              label: `${RECOMMENDATION_META[key as keyof typeof RECOMMENDATION_META]?.emoji ?? ""} ${
                RECOMMENDATION_META[key as keyof typeof RECOMMENDATION_META]?.label ?? key
              }`,
              value: count,
              colorClassName: RECOMMENDATION_BAR_COLORS[key],
            }))}
          />
        </div>

        <div className="space-y-3 rounded-xl border p-5">
          <h3 className="font-medium">Experience Distribution</h3>
          <BarList items={data.experienceDistribution.map((b) => ({ label: b.label, value: b.count }))} />
        </div>

        <div className="space-y-3 rounded-xl border p-5">
          <h3 className="font-medium">Skill Availability</h3>
          <p className="text-xs text-muted-foreground">% of candidates who have each required skill</p>
          <BarList
            items={data.skillAvailability.slice(0, 10).map((s) => ({
              label: s.skill,
              value: s.percent,
              unit: "%",
              displayValue: `${s.percent}%`,
              suffix: (
                <Badge variant="outline" className="text-[10px] px-1 py-0">
                  {s.type === "MUST_HAVE" ? "must" : "nice"}
                </Badge>
              ),
            }))}
          />
        </div>

        <div className="space-y-3 rounded-xl border p-5">
          <h3 className="font-medium">Most Common Skills in Talent Pool</h3>
          <BarList items={data.mostCommonSkills.map((s) => ({ label: s.skill, value: s.count }))} />
        </div>
      </div>

      {data.missingSkills.length > 0 && (
        <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
          <h3 className="flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4" />
            Skill Gaps Across Candidates
          </h3>
          <p className="text-sm text-muted-foreground">
            These must-have skills are held by fewer than 60% of candidates — consider whether the requirement is
            realistic for this market, or widen sourcing.
          </p>
          <div className="flex flex-wrap gap-2">
            {data.missingSkills.map((s) => (
              <Badge key={s.skill} variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-400">
                {s.skill} — {s.percent}%
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
