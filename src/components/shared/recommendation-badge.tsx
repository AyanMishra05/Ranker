import { Badge } from "@/components/ui/badge";
import { RECOMMENDATION_META, type RecommendationKey } from "@/lib/constants";
import { cn } from "@/lib/utils";

const COLOR_CLASSES: Record<RecommendationKey, string> = {
  STRONG_MATCH: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  GOOD_MATCH: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  POTENTIAL_MATCH: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  WEAK_MATCH: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30",
  NOT_A_MATCH: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
};

export function RecommendationBadge({ recommendation }: { recommendation: RecommendationKey | string }) {
  const meta = RECOMMENDATION_META[recommendation as RecommendationKey];
  if (!meta) return <Badge variant="outline">{recommendation}</Badge>;
  return (
    <Badge variant="outline" className={cn("gap-1 font-medium", COLOR_CLASSES[recommendation as RecommendationKey])}>
      <span>{meta.emoji}</span>
      {meta.label}
    </Badge>
  );
}
