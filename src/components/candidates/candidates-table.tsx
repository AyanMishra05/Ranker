"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Search, Star, X, ThumbsDown, HelpCircle, Users, ArrowRightLeft } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RecommendationBadge } from "@/components/shared/recommendation-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { fetcher, apiRequest } from "@/lib/fetcher";
import { RECOMMENDATION_META, type RecommendationKey } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface CandidateRow {
  id: string;
  name: string | null;
  email: string | null;
  currentRole: string | null;
  location: string | null;
  totalYearsExperience: number | null;
  score: {
    overallScore: number;
    mustHaveMatched: number;
    mustHaveTotal: number;
    recommendation: string;
  } | null;
  decision: { decision: string } | null;
  screeningJob: { id: string; title: string };
}

const PAGE_SIZE = 25;
const RECOMMENDATION_OPTIONS: RecommendationKey[] = [
  "STRONG_MATCH",
  "GOOD_MATCH",
  "POTENTIAL_MATCH",
  "WEAK_MATCH",
  "NOT_A_MATCH",
];

export function CandidatesTable({ jobId }: { jobId?: string }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [skills, setSkills] = useState("");
  const [decision, setDecision] = useState("all");
  const [recommendations, setRecommendations] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState("score:desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (jobId) params.set("jobId", jobId);
    if (search.trim()) params.set("search", search.trim());
    if (skills.trim()) params.set("skills", skills.trim());
    if (decision !== "all") params.set("decision", decision);
    if (recommendations.size > 0) params.set("recommendation", Array.from(recommendations).join(","));
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    return params.toString();
  }, [jobId, search, skills, decision, recommendations, sort, page]);

  const { data, isLoading, mutate } = useSWR<{ candidates: CandidateRow[]; total: number }>(
    `/api/candidates?${query}`,
    fetcher,
  );

  const candidates = data?.candidates ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function toggleRecommendation(key: string) {
    setPage(1);
    setRecommendations((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleDecision(candidateId: string, value: string) {
    try {
      await apiRequest(`/api/candidates/${candidateId}/decision`, "PATCH", { decision: value });
      mutate();
    } catch {
      toast.error("Failed to update decision");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by name, email, role..."
            className="pl-8"
          />
        </div>
        <Input
          value={skills}
          onChange={(e) => {
            setPage(1);
            setSkills(e.target.value);
          }}
          placeholder="Skills e.g. Python, AWS"
          className="max-w-56"
        />
        <Select value={decision} onValueChange={(v) => { setPage(1); setDecision(v ?? "all"); }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Decision" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Decisions</SelectItem>
            <SelectItem value="SHORTLIST">Shortlisted</SelectItem>
            <SelectItem value="MAYBE">Maybe</SelectItem>
            <SelectItem value="REJECT">Rejected</SelectItem>
            <SelectItem value="NONE">No Decision</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v ?? "score:desc")}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="score:desc">Score: High to Low</SelectItem>
            <SelectItem value="score:asc">Score: Low to High</SelectItem>
            <SelectItem value="experience:desc">Experience: Most</SelectItem>
            <SelectItem value="experience:asc">Experience: Least</SelectItem>
            <SelectItem value="name:asc">Name: A-Z</SelectItem>
            <SelectItem value="recent:desc">Recently Added</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {RECOMMENDATION_OPTIONS.map((key) => {
          const meta = RECOMMENDATION_META[key];
          const active = recommendations.has(key);
          return (
            <button
              key={key}
              onClick={() => toggleRecommendation(key)}
              className={cn(
                "flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                active ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted",
              )}
            >
              {meta.emoji} {meta.label}
            </button>
          );
        })}
        {recommendations.size > 0 && (
          <button onClick={() => setRecommendations(new Set())} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
            <X className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : candidates.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No candidates match these filters"
          description="Try adjusting your search or filters."
        />
      ) : (
        <div className="rounded-xl border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead className="w-10">Rank</TableHead>
                <TableHead>Candidate</TableHead>
                {!jobId && <TableHead>Job</TableHead>}
                <TableHead className="text-right">Score</TableHead>
                <TableHead className="text-right">Skills</TableHead>
                <TableHead>Recommendation</TableHead>
                <TableHead className="text-right">Decision</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidates.map((c, i) => (
                <TableRow key={c.id} className="group">
                  <TableCell>
                    <Checkbox checked={selected.has(c.id)} onCheckedChange={() => toggleSelect(c.id)} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{(page - 1) * PAGE_SIZE + i + 1}</TableCell>
                  <TableCell>
                    <Link href={`/jobs/${c.screeningJob.id}/candidates/${c.id}`} className="block hover:underline">
                      <p className="font-medium">{c.name ?? "Unknown Candidate"}</p>
                      <p className="text-xs text-muted-foreground">{c.currentRole ?? c.email ?? ""}</p>
                    </Link>
                  </TableCell>
                  {!jobId && (
                    <TableCell>
                      <Link href={`/jobs/${c.screeningJob.id}`} className="text-sm text-muted-foreground hover:text-foreground hover:underline">
                        {c.screeningJob.title}
                      </Link>
                    </TableCell>
                  )}
                  <TableCell className="text-right font-semibold tabular-nums">{c.score?.overallScore ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {c.score ? `${c.score.mustHaveMatched}/${c.score.mustHaveTotal}` : "—"}
                  </TableCell>
                  <TableCell>
                    {c.score ? <RecommendationBadge recommendation={c.score.recommendation} /> : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1 opacity-60 group-hover:opacity-100">
                      <Button
                        size="icon-sm"
                        variant={c.decision?.decision === "SHORTLIST" ? "default" : "outline"}
                        onClick={() => handleDecision(c.id, c.decision?.decision === "SHORTLIST" ? "NONE" : "SHORTLIST")}
                        title="Shortlist"
                      >
                        <Star className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant={c.decision?.decision === "MAYBE" ? "default" : "outline"}
                        onClick={() => handleDecision(c.id, c.decision?.decision === "MAYBE" ? "NONE" : "MAYBE")}
                        title="Maybe"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant={c.decision?.decision === "REJECT" ? "destructive" : "outline"}
                        onClick={() => handleDecision(c.id, c.decision?.decision === "REJECT" ? "NONE" : "REJECT")}
                        title="Reject"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {total} candidate{total !== 1 ? "s" : ""}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-full border bg-card px-4 py-2.5 shadow-lg">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <Button
            size="sm"
            className="gap-1.5"
            disabled={selected.size < 2}
            onClick={() => router.push(`/candidates/compare?ids=${Array.from(selected).join(",")}`)}
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            Compare
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}
    </div>
  );
}
