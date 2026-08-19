import { Badge } from "@/components/ui/badge";

const STATUS_META: Record<string, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-muted text-muted-foreground" },
  PROCESSING: { label: "Processing", className: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30" },
  READY: { label: "Ready", className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30" },
};

export function JobStatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { label: status, className: "" };
  return (
    <Badge variant="outline" className={meta.className}>
      {meta.label}
    </Badge>
  );
}
