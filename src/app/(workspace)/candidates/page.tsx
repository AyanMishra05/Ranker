import { PageHeader } from "@/components/shared/page-header";
import { CandidatesTable } from "@/components/candidates/candidates-table";

export default function CandidatesPage() {
  return (
    <div>
      <PageHeader title="Candidates" description="Search and filter every candidate across all screening jobs." />
      <div className="p-6 md:p-8">
        <CandidatesTable />
      </div>
    </div>
  );
}
