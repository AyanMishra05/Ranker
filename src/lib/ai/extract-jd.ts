import { z } from "zod";
import { chatJSON, isAiConfigured } from "./client";
import { normalizeSkill, SKILL_TAXONOMY } from "@/lib/skills-taxonomy";

const RequirementSchema = z.object({
  type: z.enum(["MUST_HAVE", "NICE_TO_HAVE"]),
  category: z.enum(["SKILL", "EXPERIENCE", "EDUCATION", "ROLE", "CERTIFICATION"]),
  label: z.string().min(1),
});

const JDExtractionSchema = z.object({
  requirements: z.array(RequirementSchema),
  experienceRequired: z.string().nullable().optional(),
});

export type ExtractedRequirement = z.infer<typeof RequirementSchema>;
export interface JDExtractionResult {
  requirements: ExtractedRequirement[];
  experienceRequired: string | null;
  source: "ai" | "heuristic";
}

const NICE_TO_HAVE_MARKERS = [
  "nice to have",
  "nice-to-have",
  "preferred",
  "bonus",
  "good to have",
  "plus",
  "a plus",
  "desirable",
];

const EDUCATION_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /ph\.?d/i, label: "PhD" },
  { pattern: /\bmaster'?s?\b\s*(degree)?|\bm\.?tech\b|\bm\.?sc\b|\bmba\b/i, label: "Master's Degree" },
  { pattern: /\bbachelor'?s?\b\s*(degree)?|\bb\.?tech\b|\bb\.?sc\b|\bb\.?e\.?\b/i, label: "Bachelor's Degree" },
];

function extractExperience(text: string): string | null {
  const match = text.match(/(\d+)\s*\+?\s*(?:-|to)?\s*(\d+)?\s*\+?\s*years?/i);
  if (!match) return null;
  if (match[2]) return `${match[1]}-${match[2]} years`;
  const hasPlus = /\d\s*\+\s*years?/i.test(match[0]);
  return `${match[1]}${hasPlus ? "+" : ""} years`;
}

function heuristicExtractJD(jobTitle: string, jobDescription: string): JDExtractionResult {
  const requirements: ExtractedRequirement[] = [];
  const lowerText = jobDescription.toLowerCase();

  requirements.push({ type: "MUST_HAVE", category: "ROLE", label: jobTitle });

  const niceMarkerIndex = NICE_TO_HAVE_MARKERS.reduce((earliest, marker) => {
    const idx = lowerText.indexOf(marker);
    if (idx === -1) return earliest;
    return earliest === -1 ? idx : Math.min(earliest, idx);
  }, -1);

  const seen = new Set<string>();
  // Cheap tokenizer: scan the taxonomy's known canonical/variant strings against the JD text.
  // DOMAIN entries (e.g. "Data Engineering", "Machine Learning") are excluded — they read as
  // fuzzy role/methodology descriptors rather than checkable skills, and tend to just restate
  // the job title, producing spurious must-have mismatches.
  for (const entry of SKILL_TAXONOMY) {
    if (entry.category === "DOMAIN") continue;
    const candidates = [entry.canonical, ...entry.variants];
    for (const candidate of candidates) {
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i");
      const match = re.exec(jobDescription);
      if (match) {
        const normalized = normalizeSkill(entry.canonical);
        if (seen.has(normalized.canonical)) break;
        seen.add(normalized.canonical);
        const isNice = niceMarkerIndex !== -1 && match.index > niceMarkerIndex;
        requirements.push({
          type: isNice ? "NICE_TO_HAVE" : "MUST_HAVE",
          category: "SKILL",
          label: normalized.canonical,
        });
        break;
      }
    }
  }

  for (const { pattern, label } of EDUCATION_PATTERNS) {
    if (pattern.test(jobDescription)) {
      requirements.push({ type: "NICE_TO_HAVE", category: "EDUCATION", label });
      break;
    }
  }

  return {
    requirements,
    experienceRequired: extractExperience(jobDescription),
    source: "heuristic",
  };
}

export async function extractJobRequirements(
  jobTitle: string,
  jobDescription: string,
): Promise<JDExtractionResult> {
  if (!(await isAiConfigured())) {
    return heuristicExtractJD(jobTitle, jobDescription);
  }

  const result = await chatJSON<unknown>({
    system: `You extract structured hiring requirements from a job description. Respond with ONLY a JSON object matching:
{"requirements": [{"type": "MUST_HAVE" | "NICE_TO_HAVE", "category": "SKILL" | "EXPERIENCE" | "EDUCATION" | "ROLE" | "CERTIFICATION", "label": string}], "experienceRequired": string | null}
Rules:
- Include exactly one ROLE requirement using the given job title.
- Classify explicitly-required skills as MUST_HAVE, and skills mentioned as "preferred"/"nice to have"/"bonus" as NICE_TO_HAVE.
- Do not include soft skills, protected characteristics, or anything about gender/age/religion/nationality.
- experienceRequired should be a short string like "2+ years" or "3-5 years", or null if not mentioned.`,
    user: `Job Title: ${jobTitle}\n\nJob Description:\n${jobDescription}`,
  });

  const parsed = JDExtractionSchema.safeParse(result);
  if (!parsed.success) {
    return heuristicExtractJD(jobTitle, jobDescription);
  }

  const requirements = parsed.data.requirements.map((r) =>
    r.category === "SKILL" ? { ...r, label: normalizeSkill(r.label).canonical } : r,
  );

  if (!requirements.some((r) => r.category === "ROLE")) {
    requirements.unshift({ type: "MUST_HAVE", category: "ROLE", label: jobTitle });
  }

  return {
    requirements,
    experienceRequired: parsed.data.experienceRequired ?? extractExperience(jobDescription),
    source: "ai",
  };
}
