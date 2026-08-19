"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Loader2, Save, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/fetcher";

export function JobDescriptionEditor({
  jobId,
  initialJobDescription,
  hasCandidates,
}: {
  jobId: string;
  initialJobDescription: string;
  hasCandidates: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initialJobDescription);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (value.trim().length < 20) {
      toast.error("Job description must be at least 20 characters.");
      return;
    }
    setSaving(true);
    try {
      await apiRequest(`/api/jobs/${jobId}`, "PATCH", { jobDescription: value });
      toast.success("Job description updated. Re-extracting requirements...");

      await apiRequest(`/api/jobs/${jobId}/requirements`, "POST");

      if (hasCandidates) {
        await apiRequest(`/api/jobs/${jobId}/rescore`, "POST");
        toast.success("Requirements re-extracted — rescreening existing candidates against the updated JD.");
      } else {
        toast.success("Requirements re-extracted from the updated job description.");
      }

      setEditing(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update job description");
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setValue(initialJobDescription);
    setEditing(false);
  }

  if (!editing) {
    return (
      <details className="rounded-xl border">
        <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-medium">
          Job Description
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setEditing(true);
            }}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        </summary>
        <p className="whitespace-pre-wrap border-t px-4 py-3 text-sm text-muted-foreground">
          {initialJobDescription}
        </p>
      </details>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Edit Job Description</p>
        <p className="text-xs text-muted-foreground">
          Saving re-extracts requirements{hasCandidates ? " and rescreens existing candidates" : ""} automatically.
        </p>
      </div>
      <Textarea value={value} onChange={(e) => setValue(e.target.value)} className="min-h-48" />
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          {hasCandidates ? "Save & Rescreen Candidates" : "Save & Re-extract Requirements"}
        </Button>
        <Button size="sm" variant="outline" onClick={handleCancel} disabled={saving} className="gap-1.5">
          <X className="h-3.5 w-3.5" />
          Cancel
        </Button>
        {saving && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <RefreshCw className="h-3 w-3 animate-spin" />
            This can take a few seconds...
          </span>
        )}
      </div>
    </div>
  );
}
