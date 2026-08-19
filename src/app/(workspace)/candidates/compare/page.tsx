"use client";

import { Suspense, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { X, ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { RecommendationBadge } from "@/components/shared/recommendation-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { fetcher } from "@/lib/fetcher";
import { Users } from "lucide-react";

interface CompareCandidate {
  id: string;
  name: string | null;
  currentRole: string | null;
  totalYearsExperience: number | null;
  score: {
    overallScore: number;
    skillsScore: number;
    experienceScore: number;
    roleScore: number;
    projectScore: number;
    educationScore: number;
    seniorityScore: number;
    recommendation: string;
  } | null;
  skills: { skillName: string }[];
  screeningJob: { id: string; title: string };
}

const METRIC_ROWS: Array<{ key: keyof NonNullable<CompareCandidate["score"]>; label: string }> = [
  { key: "overallScore", label: "Overall Score" },
  { key: "skillsScore", label: "Skills" },
  { key: "experienceScore", label: "Experience" },
  { key: "roleScore", label: "Role Alignment" },
  { key: "projectScore", label: "Projects" },
  { key: "educationScore", label: "Education" },
  { key: "seniorityScore", label: "Seniority" },
];

function CompareContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ids = searchParams.get("ids") ?? "";

  const { data, isLoading } = useSWR<{ candidates: CompareCandidate[] }>(
    ids ? `/api/candidates?ids=${ids}` : null,
    fetcher,
  );

  const candidates = data?.candidates ?? [];

  const skillUnion = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of candidates) {
      for (const s of c.skills) {
        counts.set(s.skillName, (counts.get(s.skillName) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([skill]) => skill);
  }, [candidates]);

  function removeCandidate(id: string) {
    const remaining = ids.split(",").filter((x) => x !== id);
    if (remaining.length === 0) {
      router.push("/candidates");
    } else {
      router.push(`/candidates/compare?ids=${remaining.join(",")}`);
    }
  }

  if (!ids) {
    return (
      <div className="p-8">
        <EmptyState icon={Users} title="No candidates selected" description="Select candidates from the candidates table to compare them." />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-4">
      <Button variant="ghost" size="sm" className="gap-1.5" render={<Link href="/candidates" />}>
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Candidates
      </Button>

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground w-40">Candidate</th>
                {candidates.map((c) => (
                  <th key={c.id} className="px-4 py-3 min-w-48 text-left">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link href={`/jobs/${c.screeningJob.id}/candidates/${c.id}`} className="font-semibold hover:underline">
                          {c.name ?? "Unknown"}
                        </Link>
                        <p className="text-xs text-muted-foreground">{c.currentRole}</p>
                        <p className="text-xs text-muted-foreground">{c.screeningJob.title}</p>
                      </div>
                      <button onClick={() => removeCandidate(c.id)} className="text-muted-foreground hover:text-destructive">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="px-4 py-2.5 text-muted-foreground">Recommendation</td>
                {candidates.map((c) => (
                  <td key={c.id} className="px-4 py-2.5">
                    {c.score ? <RecommendationBadge recommendation={c.score.recommendation} /> : "—"}
                  </td>
                ))}
              </tr>
              {METRIC_ROWS.map((row) => (
                <tr key={row.key} className="border-b">
                  <td className="px-4 py-2.5 text-muted-foreground">{row.label}</td>
                  {candidates.map((c) => (
                    <td key={c.id} className="px-4 py-2.5 font-medium tabular-nums">
                      {c.score ? `${Math.round(c.score[row.key] as number)}%` : "—"}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-b">
                <td className="px-4 py-2.5 text-muted-foreground">Experience</td>
                {candidates.map((c) => (
                  <td key={c.id} className="px-4 py-2.5 tabular-nums">
                    {c.totalYearsExperience != null ? `${c.totalYearsExperience} yrs` : "—"}
                  </td>
                ))}
              </tr>
              {skillUnion.map((skill) => (
                <tr key={skill} className="border-b">
                  <td className="px-4 py-2.5 text-muted-foreground">{skill}</td>
                  {candidates.map((c) => {
                    const has = c.skills.some((s) => s.skillName === skill);
                    return (
                      <td key={c.id} className={has ? "px-4 py-2.5 text-emerald-600 dark:text-emerald-400" : "px-4 py-2.5 text-muted-foreground/40"}>
                        {has ? "✓" : "✕"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <div>
      <PageHeader title="Compare Candidates" description="Line up candidates side-by-side across every scoring dimension." />
      <Suspense fallback={<div className="p-8"><Skeleton className="h-96 w-full" /></div>}>
        <CompareContent />
      </Suspense>
    </div>
  );
}
