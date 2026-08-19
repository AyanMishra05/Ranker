"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import useSWR from "swr";
import { toast } from "sonner";
import {
  UploadCloud,
  FileText,
  Loader2,
  PlayCircle,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  FolderOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { fetcher, apiRequest } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

interface ResumeRow {
  id: string;
  originalFilename: string;
  status: "PENDING" | "PARSING" | "PARSED" | "FAILED" | "DUPLICATE";
  errorMessage: string | null;
  sizeBytes: number;
  createdAt: string;
}

interface ProcessingJobData {
  id: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "COMPLETED_WITH_ERRORS" | "FAILED";
  totalItems: number;
  processedItems: number;
  failedItems: number;
  currentItemLabel: string | null;
  startedAt: string | null;
  percent: number;
}

const BATCH_SIZE = 15;

export function ScreeningWorkflowPanel({ jobId }: { jobId?: string }) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const apiBase = jobId ? `/api/jobs/${jobId}` : "/api/talent-pool";
  const startPath = jobId ? `${apiBase}/start-screening` : `${apiBase}/start-analysis`;
  const startLabel = jobId ? "Start Screening" : "Analyze & Categorize";
  const processingLabel = jobId ? "Analyzing Candidates" : "Categorizing Candidates";
  const completeLabel = jobId ? "Screening complete" : "Analysis complete";

  const { data: resumeData, mutate: mutateResumes } = useSWR<{ resumes: ResumeRow[] }>(
    `${apiBase}/resumes`,
    fetcher,
  );

  const { data: processingData, mutate: mutateProcessing } = useSWR<{ processingJob: ProcessingJobData | null }>(
    `${apiBase}/processing`,
    fetcher,
    {
      refreshInterval: (latest) => {
        const status = latest?.processingJob?.status;
        return status === "PENDING" || status === "RUNNING" ? 1200 : 0;
      },
      onSuccess: (data) => {
        if (data.processingJob && ["COMPLETED", "COMPLETED_WITH_ERRORS", "FAILED"].includes(data.processingJob.status)) {
          mutateResumes();
        }
      },
    },
  );

  const resumes = resumeData?.resumes ?? [];
  const counts = useMemo(() => {
    const pending = resumes.filter((r) => r.status === "PENDING").length;
    const parsed = resumes.filter((r) => r.status === "PARSED").length;
    const duplicate = resumes.filter((r) => r.status === "DUPLICATE").length;
    const failed = resumes.filter((r) => r.status === "FAILED");
    const retryableFailed = failed.filter((r) => r.errorMessage && !r.errorMessage.startsWith("File exceeds") && !r.errorMessage.startsWith("Unsupported") && !r.errorMessage.startsWith("File is empty"));
    return { pending, parsed, duplicate, failed: failed.length, retryableFailed: retryableFailed.length };
  }, [resumes]);

  const processingJob = processingData?.processingJob ?? null;
  const isProcessing = processingJob?.status === "PENDING" || processingJob?.status === "RUNNING";

  const estimatedRemaining = useMemo(() => {
    if (!processingJob || !isProcessing || !startTimeRef.current) return null;
    const done = processingJob.processedItems + processingJob.failedItems;
    if (done < 3) return null;
    const elapsed = Date.now() - startTimeRef.current;
    const rate = elapsed / done;
    const remaining = processingJob.totalItems - done;
    const ms = rate * remaining;
    const minutes = Math.ceil(ms / 60000);
    return minutes <= 1 ? "< 1 min" : `${minutes} min`;
  }, [processingJob, isProcessing]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;
      setUploading(true);
      setUploadProgress({ done: 0, total: acceptedFiles.length });

      const batches: File[][] = [];
      for (let i = 0; i < acceptedFiles.length; i += BATCH_SIZE) {
        batches.push(acceptedFiles.slice(i, i + BATCH_SIZE));
      }

      let totalReady = 0;
      let totalDuplicates = 0;
      let totalFailed = 0;

      for (const batch of batches) {
        const form = new FormData();
        for (const file of batch) form.append("files", file);
        try {
          const res = await fetch(`${apiBase}/resumes`, { method: "POST", body: form });
          if (!res.ok) throw new Error("Upload failed");
          const result: { ready: number; duplicates: number; failed: number } = await res.json();
          totalReady += result.ready;
          totalDuplicates += result.duplicates;
          totalFailed += result.failed;
        } catch {
          toast.error("A batch failed to upload. Continuing with remaining files.");
        }
        setUploadProgress((prev) => (prev ? { done: prev.done + batch.length, total: prev.total } : prev));
        mutateResumes();
      }

      setUploading(false);
      setUploadProgress(null);
      toast.success(
        `${totalReady} ready${totalDuplicates ? `, ${totalDuplicates} duplicates` : ""}${totalFailed ? `, ${totalFailed} failed` : ""}`,
      );
      mutateResumes();
    },
    [apiBase, mutateResumes],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
  });

  const folderInputRef = useRef<HTMLInputElement>(null);

  function handleFolderChange(e: React.ChangeEvent<HTMLInputElement>) {
    const allFiles = Array.from(e.target.files ?? []);
    const resumeFiles = allFiles.filter((f) => /\.(pdf|docx)$/i.test(f.name));
    e.target.value = "";
    if (resumeFiles.length === 0) {
      toast.error("No PDF or DOCX files found in that folder.");
      return;
    }
    if (resumeFiles.length < allFiles.length) {
      toast.info(`Skipping ${allFiles.length - resumeFiles.length} non-resume file(s) in that folder.`);
    }
    onDrop(resumeFiles);
  }

  async function handleStartScreening() {
    try {
      startTimeRef.current = Date.now();
      await apiRequest(startPath, "POST");
      toast.success(`${startLabel} started. You can keep working — this runs in the background.`);
      mutateProcessing();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to start: ${startLabel.toLowerCase()}`);
    }
  }

  async function handleRetryFailed() {
    try {
      startTimeRef.current = Date.now();
      await apiRequest(`${apiBase}/resumes/retry-failed`, "POST");
      toast.success("Retrying failed resumes.");
      mutateProcessing();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to retry");
    }
  }

  return (
    <div className="space-y-6">
      {processingJob && (
        <div className="rounded-xl border bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-medium">
              {isProcessing ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
              ) : processingJob.status === "COMPLETED" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              )}
              {isProcessing ? processingLabel : completeLabel}
            </div>
            {estimatedRemaining && (
              <span className="text-sm text-muted-foreground">Estimated remaining: {estimatedRemaining}</span>
            )}
          </div>
          <Progress value={processingJob.percent} />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {processingJob.processedItems + processingJob.failedItems} / {processingJob.totalItems} resumes processed
              {processingJob.failedItems > 0 && ` (${processingJob.failedItems} failed)`}
            </span>
            {processingJob.currentItemLabel && isProcessing && (
              <span className="truncate max-w-56">Currently analyzing: {processingJob.currentItemLabel}</span>
            )}
          </div>
          {!isProcessing && counts.retryableFailed > 0 && (
            <Button size="sm" variant="outline" onClick={handleRetryFailed} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              Retry {counts.retryableFailed} Failed
            </Button>
          )}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">Upload Resumes</h2>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => folderInputRef.current?.click()}>
            <FolderOpen className="h-3.5 w-3.5" />
            Select Folder
          </Button>
          <input
            ref={folderInputRef}
            type="file"
            multiple
            // webkitdirectory / directory aren't in React's input typings but are supported by Chrome, Edge, and Firefox.
            {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
            className="hidden"
            onChange={handleFolderChange}
          />
        </div>
        <div
          {...getRootProps()}
          className={cn(
            "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer",
            isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/40 hover:bg-muted/40",
          )}
        >
          <input {...getInputProps()} />
          <UploadCloud className="h-8 w-8 text-muted-foreground" />
          <p className="font-medium">Drag & drop resumes here, or click to browse</p>
          <p className="text-sm text-muted-foreground">
            Supports PDF and DOCX — up to 200-300 files at once, or use &ldquo;Select Folder&rdquo; above for a whole
            directory
          </p>
        </div>

        {uploading && uploadProgress && (
          <div className="space-y-1.5">
            <Progress value={(uploadProgress.done / uploadProgress.total) * 100} />
            <p className="text-sm text-muted-foreground">
              Uploading {uploadProgress.done} / {uploadProgress.total} files...
            </p>
          </div>
        )}

        {resumes.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 rounded-lg border bg-muted/30 px-4 py-3 text-sm">
            <span className="font-medium">{resumes.length} resumes uploaded</span>
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {counts.pending + counts.parsed} ready
            </span>
            {counts.duplicate > 0 && (
              <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                <Copy className="h-3.5 w-3.5" />
                {counts.duplicate} duplicates
              </span>
            )}
            {counts.failed > 0 && (
              <span className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
                <XCircle className="h-3.5 w-3.5" />
                {counts.failed} failed
              </span>
            )}
          </div>
        )}

        {counts.pending > 0 && !isProcessing && (
          <Button onClick={handleStartScreening} size="lg" className="gap-2">
            <PlayCircle className="h-4 w-4" />
            {startLabel} {counts.pending} Resume{counts.pending !== 1 ? "s" : ""}
          </Button>
        )}

        {resumes.filter((r) => r.status === "FAILED").length > 0 && (
          <details className="rounded-lg border">
            <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium">
              View failed uploads ({resumes.filter((r) => r.status === "FAILED").length})
            </summary>
            <div className="divide-y border-t">
              {resumes
                .filter((r) => r.status === "FAILED")
                .map((r) => (
                  <div key={r.id} className="flex items-center gap-2 px-4 py-2 text-sm">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{r.originalFilename}</span>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">{r.errorMessage}</span>
                  </div>
                ))}
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
