import { z } from "zod";
import { chatJSON, isAiConfigured } from "./client";
import { normalizeSkill } from "@/lib/skills-taxonomy";
import { CATEGORY_SIGNALS, TECH_CATEGORIES, TECH_CATEGORY_META, type TechCategoryKey } from "@/lib/categorization/category-taxonomy";

export interface CategorizationCandidateInput {
  currentRole: string | null;
  totalYearsExperience: number | null;
  skills: { skillName: string; evidenceSnippet?: string | null }[];
  experiences: { title: string | null; company: string | null; description: string | null }[];
}

export interface SecondaryCategory {
  category: TechCategoryKey;
  confidence: number;
}

export interface CategorizationResult {
  primaryCategory: TechCategoryKey;
  primaryConfidence: number;
  secondaryCategories: SecondaryCategory[];
  reasoning: string;
  source: "ai" | "heuristic";
}

const MIN_PRIMARY_SCORE = 4;
const MIN_SECONDARY_SCORE = 3;
const MAX_SIGNAL_CAP = 20;

function scoreCategory(input: CategorizationCandidateInput, key: TechCategoryKey) {
  const signal = CATEGORY_SIGNALS[key];
  if (signal.skills.length === 0) return { score: 0, matchedBreadth: 0, entriesWithSignal: 0 };

  const candidateSkillNames = new Set(input.skills.map((s) => normalizeSkill(s.skillName).canonical));
  const experienceDescriptions = input.experiences.map((e) => (e.description ?? "").toLowerCase());

  let score = 0;
  let matchedBreadth = 0;
  for (const skill of signal.skills) {
    if (!candidateSkillNames.has(skill)) continue;
    matchedBreadth++;
    score += 2;
    // Evidence must come from an actual experience/project description — a
    // skill's own `evidenceSnippet` often just captures the flat skills-list
    // line it was extracted from, which is exactly the "mentioned once"
    // signal we're trying to NOT reward here.
    const hasEvidence = experienceDescriptions.some((d) => d.includes(skill.toLowerCase()));
    if (hasEvidence) score += 3;
  }

  const titleText = [input.currentRole, ...input.experiences.map((e) => e.title)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (signal.titleKeywords.some((kw) => titleText.includes(kw))) score += 1;

  let entriesWithSignal = 0;
  for (const desc of experienceDescriptions) {
    if (signal.skills.some((skill) => desc.includes(skill.toLowerCase()))) entriesWithSignal++;
  }
  if (entriesWithSignal > 1) score += 2 * (entriesWithSignal - 1);

  return { score, matchedBreadth, entriesWithSignal };
}

function heuristicCategorize(input: CategorizationCandidateInput): CategorizationResult {
  const scored = TECH_CATEGORIES.filter((k) => k !== "OTHER").map((key) => ({
    key,
    ...scoreCategory(input, key),
  }));
  scored.sort((a, b) => b.score - a.score);

  const top = scored[0];
  if (!top || top.score < MIN_PRIMARY_SCORE) {
    return {
      primaryCategory: "OTHER",
      primaryConfidence: 20,
      secondaryCategories: [],
      reasoning: "No category had enough distinct, evidenced skills to confidently classify this candidate.",
      source: "heuristic",
    };
  }

  const secondaryCategories: SecondaryCategory[] = scored
    .slice(1)
    .filter((s) => s.score >= MIN_SECONDARY_SCORE)
    .slice(0, 2)
    .map((s) => ({ category: s.key, confidence: Math.min(100, Math.round((s.score / MAX_SIGNAL_CAP) * 100)) }));

  const reasoning = `Matched ${top.matchedBreadth} relevant skill${top.matchedBreadth === 1 ? "" : "s"} for ${TECH_CATEGORY_META[top.key].label}${
    top.entriesWithSignal > 0 ? `, with evidence across ${top.entriesWithSignal} work experience entr${top.entriesWithSignal === 1 ? "y" : "ies"}` : ""
  }.`;

  return {
    primaryCategory: top.key,
    primaryConfidence: Math.min(100, Math.round((top.score / MAX_SIGNAL_CAP) * 100)),
    secondaryCategories,
    reasoning,
    source: "heuristic",
  };
}

const CategorizationSchema = z.object({
  primaryCategory: z.enum(TECH_CATEGORIES as [TechCategoryKey, ...TechCategoryKey[]]),
  primaryConfidence: z.number().min(0).max(100),
  secondaryCategories: z
    .array(
      z.object({
        category: z.enum(TECH_CATEGORIES as [TechCategoryKey, ...TechCategoryKey[]]),
        confidence: z.number().min(0).max(100),
      }),
    )
    .optional(),
  reasoning: z.string().optional(),
});

export async function categorizeCandidate(input: CategorizationCandidateInput): Promise<CategorizationResult> {
  const heuristic = heuristicCategorize(input);
  if (!(await isAiConfigured())) return heuristic;

  const categoryList = TECH_CATEGORIES.map((k) => `${k} (${TECH_CATEGORY_META[k].label})`).join(", ");

  const result = await chatJSON<unknown>({
    system: `You classify a candidate's primary technical domain from their structured resume profile. Categories: ${categoryList}.
Respond with ONLY JSON: {"primaryCategory": string, "primaryConfidence": number, "secondaryCategories": [{"category": string, "confidence": number}], "reasoning": string}
Rules:
- Base the classification on depth, frequency across distinct roles/projects, and evidence of real work — NOT a single keyword mention. Someone who mentions Python and TensorFlow once in a skills list, with no project or work-experience evidence, should NOT be classified as AI_ML.
- primaryCategory and each secondaryCategories.category must be one of the exact category codes listed above.
- primaryConfidence and confidence are 0-100.
- secondaryCategories is at most 2 entries, only include categories with real supporting signal.
- reasoning is 1-2 sentences citing specific skills/experience that justify the classification.
- If there isn't enough signal for any category, use "OTHER" with a low confidence.
- Never use gender, age, ethnicity, religion, or any protected characteristic in the classification.`,
    user: JSON.stringify({
      currentRole: input.currentRole,
      totalYearsExperience: input.totalYearsExperience,
      skills: input.skills.map((s) => s.skillName),
      experiences: input.experiences.map((e) => ({ title: e.title, company: e.company, description: e.description })),
    }),
    maxTokens: 400,
  });

  const parsed = CategorizationSchema.safeParse(result);
  if (!parsed.success) return heuristic;

  return {
    primaryCategory: parsed.data.primaryCategory,
    primaryConfidence: parsed.data.primaryConfidence,
    secondaryCategories: parsed.data.secondaryCategories ?? [],
    reasoning: parsed.data.reasoning ?? heuristic.reasoning,
    source: "ai",
  };
}
