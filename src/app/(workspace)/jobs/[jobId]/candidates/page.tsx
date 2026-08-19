import { CandidatesTable } from "@/components/candidates/candidates-table";

export default async function JobCandidatesPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return (
    <div className="p-6 md:p-8">
      <CandidatesTable jobId={jobId} />
    </div>
  );
}
