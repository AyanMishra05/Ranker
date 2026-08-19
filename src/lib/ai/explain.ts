import { chatJSON, isAiConfigured } from "./client";
import { RECOMMENDATION_META, type RecommendationKey } from "@/lib/constants";
import type { ScoringResult } from "@/lib/scoring/engine";

function heuristicExplanation(
  candidateName: string | null,
  jobTitle: string,
  result: ScoringResult,
): string {
  const name = candidateName ?? "This candidate";
  const label = RECOMMENDATION_META[result.recommendation].label;
  const parts = [
    `${name} is a ${label.toLowerCase()} for the ${jobTitle} role with an overall score of ${result.overallScore}/100.`,
    `Matched ${result.mustHaveMatched}/${result.mustHaveTotal} must-have skills.`,
  ];
  if (result.strengths.length) parts.push(`Strengths: ${result.strengths.slice(0, 3).join("; ")}.`);
  if (result.missing.length) parts.push(`Gaps: ${result.missing.slice(0, 3).join("; ")}.`);
  return parts.join(" ");
}

/**
 * Generates a short human-readable explanation for an already-computed
 * score. The AI is used purely for phrasing — every fact it can reference
 * (strengths/missing/score) was already computed deterministically, so a
 * bad or missing AI response only affects wording, never the ranking.
 */
export async function generateExplanation(
  candidateName: string | null,
  jobTitle: string,
  result: ScoringResult,
): Promise<string> {
  const fallback = heuristicExplanation(candidateName, jobTitle, result);
  if (!(await isAiConfigured())) return fallback;

  const response = await chatJSON<{ explanation?: string }>({
    system: `You write a short (2-4 sentence) recruiter-facing explanation of why a candidate received a match score. Respond with ONLY JSON: {"explanation": string}. Base the explanation strictly on the provided facts — do not invent skills, companies, or experience not listed. Never reference gender, age, ethnicity, religion, or any protected characteristic.`,
    user: JSON.stringify({
      candidateName: candidateName ?? "The candidate",
      jobTitle,
      overallScore: result.overallScore,
      recommendation: RECOMMENDATION_META[result.recommendation as RecommendationKey].label,
      mustHaveMatched: result.mustHaveMatched,
      mustHaveTotal: result.mustHaveTotal,
      strengths: result.strengths,
      missing: result.missing,
    }),
    maxTokens: 300,
  });

  return response?.explanation?.trim() || fallback;
}
