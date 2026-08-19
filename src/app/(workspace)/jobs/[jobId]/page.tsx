import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { RequirementsEditor } from "@/components/jobs/requirements-editor";
import { JobDescriptionEditor } from "@/components/jobs/job-description-editor";
import { ScreeningWorkflowPanel } from "@/components/jobs/screening-workflow-panel";

export default async function JobOverviewPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const job = await db.screeningJob.findUnique({
    where: { id: jobId },
    include: {
      requirements: { orderBy: { createdAt: "asc" } },
      _count: { select: { candidates: true } },
    },
  });

  if (!job) notFound();

  const hasCandidates = job._count.candidates > 0;

  return (
    <div className="p-6 md:p-8 space-y-8">
      <RequirementsEditor
        key={job.updatedAt.getTime()}
        jobId={job.id}
        initialRequirements={job.requirements.map((r) => ({ type: r.type, category: r.category, label: r.label }))}
        hasCandidates={hasCandidates}
      />

      <JobDescriptionEditor jobId={job.id} initialJobDescription={job.jobDescription} hasCandidates={hasCandidates} />

      <ScreeningWorkflowPanel jobId={job.id} />
    </div>
  );
}
