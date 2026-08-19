import Link from "next/link";
import { Briefcase, Users, TrendingUp, Star, ArrowRight, PlayCircle, FileSearch } from "lucide-react";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { JobStatusBadge } from "@/components/jobs/job-status-badge";
import { Button } from "@/components/ui/button";
import { ViewDemoButton } from "@/components/landing/view-demo-button";

// This page queries the DB directly for live counts — force dynamic rendering
// so it isn't frozen at build time (and doesn't need DB access during build).
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [jobsCount, candidatesCount, shortlistedCount, avgScore, recentJobs] = await Promise.all([
    db.screeningJob.count(),
    db.candidate.count(),
    db.recruiterDecision.count({ where: { decision: "SHORTLIST" } }),
    db.candidateScore.aggregate({ _avg: { overallScore: true } }),
    db.screeningJob.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { candidates: true, resumes: true } } },
    }),
  ]);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="An overview of your screening activity."
        actions={
          <Button render={<Link href="/jobs/new" />} className="gap-1.5">
            New Screening Job
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        }
      />

      <div className="p-6 md:p-8 space-y-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Screening Jobs" value={jobsCount} icon={Briefcase} />
          <StatCard label="Candidates Screened" value={candidatesCount} icon={Users} />
          <StatCard
            label="Average Match Score"
            value={avgScore._avg.overallScore ? Math.round(avgScore._avg.overallScore) : "—"}
            icon={TrendingUp}
          />
          <StatCard label="Shortlisted" value={shortlistedCount} icon={Star} />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Recent Screening Jobs</h2>
            {recentJobs.length > 0 && (
              <Link href="/jobs" className="text-sm text-primary hover:underline">
                View all
              </Link>
            )}
          </div>

          {recentJobs.length === 0 ? (
            <EmptyState
              icon={FileSearch}
              title="No screening jobs yet"
              description="Create your first screening job, or explore a pre-populated demo to see the full experience."
              action={
                <div className="flex gap-2">
                  <Button render={<Link href="/jobs/new" />}>Create Screening Job</Button>
                  <ViewDemoButton />
                </div>
              }
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recentJobs.map((job) => (
                <Link
                  key={job.id}
                  href={`/jobs/${job.id}`}
                  className="rounded-xl border bg-card p-4 space-y-3 hover:border-primary/40 hover:shadow-sm transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium leading-tight">{job.title}</p>
                    <JobStatusBadge status={job.status} />
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>{job._count.candidates} candidates</span>
                    <span>{job._count.resumes} resumes</span>
                  </div>
                  {job.isDemo && (
                    <div className="flex items-center gap-1.5 text-xs text-primary">
                      <PlayCircle className="h-3 w-3" />
                      Demo job
                    </div>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
