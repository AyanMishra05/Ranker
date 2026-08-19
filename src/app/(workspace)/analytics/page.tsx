"use client";

import { useState } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { JobScopeSelector } from "@/components/analytics/job-scope-selector";
import { AnalyticsView } from "@/components/analytics/analytics-view";

export default function GlobalAnalyticsPage() {
  const [scope, setScope] = useState("all");

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Understand your talent pool and screening outcomes."
        actions={<JobScopeSelector value={scope} onChange={setScope} />}
      />
      <div className="p-6 md:p-8">
        <AnalyticsView jobId={scope === "all" ? undefined : scope} />
      </div>
    </div>
  );
}
