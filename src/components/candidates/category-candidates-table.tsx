"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Search, Star, ThumbsDown, HelpCircle, Users } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { fetcher, apiRequest } from "@/lib/fetcher";
import type { TechCategoryKey } from "@/lib/categorization/category-taxonomy";

interface CategoryCandidateRow {
  id: string;
  name: string | null;
  email: string | null;
  currentRole: string | null;
  totalYearsExperience: number | null;
  categoryScore: { overallScore: number } | null;
  category: { primaryConfidence: number } | null;
  decision: { decision: string } | null;
}

const PAGE_SIZE = 25;

export function CategoryCandidatesTable({ category }: { category: TechCategoryKey }) {
  const [search, setSearch] = useState("");
  const [skills, setSkills] = useState("");
  const [decision, setDecision] = useState("all");
  const [sort, setSort] = useState("score:desc");
  const [page, setPage] = useState(1);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (skills.trim()) params.set("skills", skills.trim());
    if (decision !== "all") params.set("decision", decision);
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    return params.toString();
  }, [search, skills, decision, sort, page]);

  const { data, isLoading, mutate } = useSWR<{ candidates: CategoryCandidateRow[]; total: number }>(
    `/api/talent-pool/categories/${category}?${query}`,
    fetcher,
  );

  const candidates = data?.candidates ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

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

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : candidates.length === 0 ? (
        <EmptyState icon={Users} title="No candidates match these filters" description="Try adjusting your search or filters." />
      ) : (
        <div className="rounded-xl border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">Rank</TableHead>
                <TableHead>Candidate</TableHead>
                <TableHead className="text-right">Score</TableHead>
                <TableHead className="text-right">Confidence</TableHead>
                <TableHead className="text-right">Experience</TableHead>
                <TableHead className="text-right">Decision</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidates.map((c, i) => (
                <TableRow key={c.id} className="group">
                  <TableCell className="text-muted-foreground">{(page - 1) * PAGE_SIZE + i + 1}</TableCell>
                  <TableCell>
                    <Link href={`/talent-pool/candidates/${c.id}`} className="block hover:underline">
                      <p className="font-medium">{c.name ?? "Unknown Candidate"}</p>
                      <p className="text-xs text-muted-foreground">{c.currentRole ?? c.email ?? ""}</p>
                    </Link>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {c.categoryScore?.overallScore ?? "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {c.category ? <Badge variant="outline">{Math.round(c.category.primaryConfidence)}%</Badge> : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {c.totalYearsExperience != null ? `${c.totalYearsExperience} yrs` : "—"}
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
    </div>
  );
}
