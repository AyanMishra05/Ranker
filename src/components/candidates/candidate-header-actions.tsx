"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Star, ThumbsDown, HelpCircle, RotateCcw, Eye, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/fetcher";

export function CandidateHeaderActions({
  candidateId,
  initialDecision,
}: {
  candidateId: string;
  initialDecision: string;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState(initialDecision);
  const [saving, setSaving] = useState(false);

  async function setDecisionValue(value: string) {
    const next = decision === value ? "NONE" : value;
    setSaving(true);
    try {
      await apiRequest(`/api/candidates/${candidateId}/decision`, "PATCH", { decision: next });
      setDecision(next);
      router.refresh();
    } catch {
      toast.error("Failed to update decision");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant={decision === "SHORTLIST" ? "default" : "outline"}
        size="sm"
        className="gap-1.5"
        disabled={saving}
        onClick={() => setDecisionValue("SHORTLIST")}
      >
        <Star className="h-3.5 w-3.5" />
        Shortlist
      </Button>
      <Button
        variant={decision === "MAYBE" ? "default" : "outline"}
        size="sm"
        className="gap-1.5"
        disabled={saving}
        onClick={() => setDecisionValue("MAYBE")}
      >
        <HelpCircle className="h-3.5 w-3.5" />
        Maybe
      </Button>
      <Button
        variant={decision === "REJECT" ? "destructive" : "outline"}
        size="sm"
        className="gap-1.5"
        disabled={saving}
        onClick={() => setDecisionValue("REJECT")}
      >
        <ThumbsDown className="h-3.5 w-3.5" />
        Reject
      </Button>
      {decision !== "NONE" && (
        <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" disabled={saving} onClick={() => setDecisionValue("NONE")}>
          <RotateCcw className="h-3.5 w-3.5" />
          Clear
        </Button>
      )}
      <div className="ml-auto flex items-center gap-2">
        <Button variant="outline" size="sm" className="gap-1.5" render={<a href={`/api/candidates/${candidateId}/resume?mode=view`} target="_blank" rel="noreferrer" />}>
          <Eye className="h-3.5 w-3.5" />
          View Resume
        </Button>
        <Button variant="outline" size="sm" className="gap-1.5" render={<a href={`/api/candidates/${candidateId}/resume?mode=download`} />}>
          <Download className="h-3.5 w-3.5" />
          Download
        </Button>
      </div>
    </div>
  );
}
