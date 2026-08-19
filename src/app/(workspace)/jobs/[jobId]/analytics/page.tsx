import { AnalyticsView } from "@/components/analytics/analytics-view";

export default async function JobAnalyticsPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return (
    <div className="p-6 md:p-8">
      <AnalyticsView jobId={jobId} />
    </div>
  );
}
