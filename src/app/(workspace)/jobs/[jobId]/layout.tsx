import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { JobDetailHeader } from "@/components/jobs/job-detail-header";
import { JobTabsNav } from "@/components/jobs/job-tabs-nav";

export default async function JobDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  const job = await db.screeningJob.findUnique({
    where: { id: jobId },
    include: { _count: { select: { candidates: true, resumes: true } } },
  });

  if (!job) notFound();

  return (
    <div>
      <JobDetailHeader job={job} />
      <JobTabsNav jobId={job.id} />
      {children}
    </div>
  );
}
