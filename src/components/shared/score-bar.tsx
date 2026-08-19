import { cn } from "@/lib/utils";

function colorForScore(score: number): string {
  if (score >= 85) return "bg-emerald-500";
  if (score >= 70) return "bg-emerald-400";
  if (score >= 55) return "bg-amber-400";
  if (score >= 35) return "bg-orange-400";
  return "bg-red-400";
}

export function ScoreBar({
  label,
  score,
  className,
}: {
  label: string;
  score: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium tabular-nums">{Math.round(score)}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", colorForScore(score))}
          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        />
      </div>
    </div>
  );
}

export function BigScoreRing({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;
  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90">
        <circle cx="48" cy="48" r="42" strokeWidth="8" className="stroke-muted fill-none" />
        <circle
          cx="48"
          cy="48"
          r="42"
          strokeWidth="8"
          strokeLinecap="round"
          className={cn("fill-none transition-all", colorForScore(score).replace("bg-", "stroke-"))}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold tabular-nums">{Math.round(score)}</span>
        <span className="text-[10px] text-muted-foreground">/ 100</span>
      </div>
    </div>
  );
}
