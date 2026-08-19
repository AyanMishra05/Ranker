import { chatJSON, isAiConfigured } from "./client";
import { TECH_CATEGORY_META, type TechCategoryKey } from "@/lib/categorization/category-taxonomy";
import type { CategoryScoreResult } from "@/lib/scoring/category-engine";

function heuristicExplanation(candidateName: string | null, category: TechCategoryKey, result: CategoryScoreResult): string {
  const name = candidateName ?? "This candidate";
  const label = TECH_CATEGORY_META[category].label;
  const parts = [`${name} scores ${result.overallScore}/100 for ${label}.`];
  if (result.strengths.length) parts.push(`Strengths: ${result.strengths.slice(0, 3).join("; ")}.`);
  if (result.gaps.length) parts.push(`Gaps: ${result.gaps.slice(0, 3).join("; ")}.`);
  return parts.join(" ");
}

/**
 * Same pattern as ai/explain.ts — phrases an already-computed category score;
 * never influences the numbers, so a bad/missing AI response only costs wording.
 */
export async function generateCategoryExplanation(
  candidateName: string | null,
  category: TechCategoryKey,
  result: CategoryScoreResult,
): Promise<string> {
  const fallback = heuristicExplanation(candidateName, category, result);
  if (!(await isAiConfigured())) return fallback;

  const response = await chatJSON<{ explanation?: string }>({
    system: `You write a short (2-4 sentence) recruiter-facing explanation of why a candidate received a given category-fit score. Respond with ONLY JSON: {"explanation": string}. Base it strictly on the provided facts — do not invent skills or experience not listed. Never reference gender, age, ethnicity, religion, or any protected characteristic.`,
    user: JSON.stringify({
      candidateName: candidateName ?? "The candidate",
      category: TECH_CATEGORY_META[category].label,
      overallScore: result.overallScore,
      strengths: result.strengths,
      gaps: result.gaps,
    }),
    maxTokens: 300,
  });

  return response?.explanation?.trim() || fallback;
}
