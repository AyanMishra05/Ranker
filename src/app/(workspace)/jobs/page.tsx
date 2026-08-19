import Link from "next/link";
import { ArrowRight, Briefcase } from "lucide-react";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { JobStatusBadge } from "@/components/jobs/job-status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ViewDemoButton } from "@/components/landing/view-demo-button";

export const dynamic = "force-dynamic";

export default async function JobsListPage() {
  const jobs = await db.screeningJob.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { candidates: true, resumes: true } },
      scores: { select: { overallScore: true } },
    },
  });

  return (
    <div>
      <PageHeader
        title="Screening Jobs"
        description="Every job description you've screened candidates against."
        actions={
          <Button render={<Link href="/jobs/new" />} className="gap-1.5">
            New Screening Job
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        }
      />

      <div className="p-6 md:p-8">
        {jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No screening jobs yet"
            description="Create a screening job to start uploading and ranking resumes."
            action={
              <div className="flex gap-2">
                <Button render={<Link href="/jobs/new" />}>Create Screening Job</Button>
                <ViewDemoButton />
              </div>
            }
          />
        ) : (
          <div className="rounded-xl border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead className="text-right">Resumes</TableHead>
                  <TableHead className="text-right">Candidates</TableHead>
                  <TableHead className="text-right">Avg. Score</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((job) => {
                  const avg = job.scores.length
                    ? Math.round(job.scores.reduce((s, c) => s + c.overallScore, 0) / job.scores.length)
                    : null;
                  return (
                    <TableRow key={job.id} className="cursor-pointer">
                      <TableCell className="font-medium">
                        <Link href={`/jobs/${job.id}`} className="hover:underline">
                          {job.title}
                          {job.isDemo && <span className="ml-2 text-xs text-primary">(Demo)</span>}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <JobStatusBadge status={job.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">{job.location ?? "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">{job._count.resumes}</TableCell>
                      <TableCell className="text-right tabular-nums">{job._count.candidates}</TableCell>
                      <TableCell className="text-right tabular-nums">{avg ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {job.createdAt.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
