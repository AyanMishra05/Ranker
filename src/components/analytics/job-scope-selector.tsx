"use client";

import useSWR from "swr";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetcher } from "@/lib/fetcher";

interface JobOption {
  id: string;
  title: string;
}

export function JobScopeSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { data } = useSWR<{ jobs: JobOption[] }>("/api/jobs", fetcher);
  const jobs = data?.jobs ?? [];

  return (
    <Select value={value} onValueChange={(v) => onChange(v ?? "all")}>
      <SelectTrigger className="w-56">
        <SelectValue placeholder="All Jobs" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All Screening Jobs</SelectItem>
        {jobs.map((job) => (
          <SelectItem key={job.id} value={job.id}>
            {job.title}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
