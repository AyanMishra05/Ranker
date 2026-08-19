import { z } from "zod";
import { chatJSON, isAiConfigured } from "./client";
import { normalizeSkill, SKILL_TAXONOMY, type SkillCategoryKey } from "@/lib/skills-taxonomy";
import { extractExperienceEntriesHeuristic, totalYearsFromEntries } from "@/lib/parsing/extract-experience";

const ExperienceSchema = z.object({
  title: z.string().nullable().optional(),
  company: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
});

const CandidateSchema = z.object({
  name: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  linkedinUrl: z.string().nullable().optional(),
  githubUrl: z.string().nullable().optional(),
  portfolioUrl: z.string().nullable().optional(),
  currentRole: z.string().nullable().optional(),
  totalYearsExperience: z.number().nullable().optional(),
  education: z.array(z.string()).optional(),
  certifications: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
  experiences: z.array(ExperienceSchema).optional(),
});

export interface ExtractedSkill {
  skillName: string;
  category: SkillCategoryKey;
  evidenceSnippet?: string;
}

export interface ExtractedExperience {
  title: string | null;
  company: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
}

export interface ExtractedCandidate {
  name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  currentRole: string | null;
  totalYearsExperience: number | null;
  education: string[];
  certifications: string[];
  skills: ExtractedSkill[];
  experiences: ExtractedExperience[];
  source: "ai" | "heuristic";
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(\+?\d{1,3}[\s.-]?)?\(?\d{3,4}\)?[\s.-]?\d{3}[\s.-]?\d{3,4}/;
const LINKEDIN_RE = /(https?:\/\/)?(www\.)?linkedin\.com\/[a-zA-Z0-9\-_/%.]+/i;
const GITHUB_RE = /(https?:\/\/)?(www\.)?github\.com\/[a-zA-Z0-9\-_/]+/i;
const PORTFOLIO_RE = /(https?:\/\/)?(www\.)?[a-zA-Z0-9\-]+\.(dev|me|io|com)\/[a-zA-Z0-9\-_/]*/i;

const INTERN_LABEL_RE = /\bintern(?:ship)?\b/i;

const ROLE_KEYWORDS = [
  "engineer",
  "developer",
  "analyst",
  "manager",
  "designer",
  "scientist",
  "architect",
  "consultant",
  "specialist",
  "lead",
  "director",
];

const EDUCATION_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /ph\.?d[^\n]{0,60}/i, label: "PhD" },
  { pattern: /\bmaster'?s?\b\s*(of|in)?[^\n]{0,60}|\bm\.?tech\b[^\n]{0,60}|\bm\.?sc\b[^\n]{0,60}|\bmba\b[^\n]{0,60}/i, label: "Master's Degree" },
  { pattern: /\bbachelor'?s?\b\s*(of|in)?[^\n]{0,60}|\bb\.?tech\b[^\n]{0,60}|\bb\.?sc\b[^\n]{0,60}|\bb\.?e\.?\b[^\n]{0,60}/i, label: "Bachelor's Degree" },
];

function normalizeUrl(match: string | null): string | null {
  if (!match) return null;
  return match.startsWith("http") ? match : `https://${match}`;
}

function guessName(text: string): string | null {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    if (line.length > 40) continue;
    if (/\d/.test(line)) continue;
    if (EMAIL_RE.test(line) || LINKEDIN_RE.test(line)) continue;
    const words = line.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-z.'-]+$/.test(w))) {
      return line;
    }
  }
  return null;
}

function guessCurrentRole(text: string): string | null {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines.slice(0, 15)) {
    const lower = line.toLowerCase();
    if (ROLE_KEYWORDS.some((kw) => lower.includes(kw)) && line.length < 60) {
      const truncated = line.split(/\s+with\s+|\s+having\s+|\s+who\s+|,\s*\d/i)[0];
      return truncated.replace(/[|,-]\s*$/, "").trim();
    }
  }
  return null;
}

function estimateYearsExperience(text: string, entries: ReturnType<typeof extractExperienceEntriesHeuristic>): number | null {
  const directMention = text.match(/(\d+(?:\.\d+)?)\+?\s*years?\s*(of)?\s*(experience|exp)/i);
  if (directMention) return parseFloat(directMention[1]);

  // Sum actual dated entries from the Experience section rather than scanning
  // every 4-digit number in the document — that used to conflate graduation
  // years, birth years, etc. with real employment and wildly overcount.
  return totalYearsFromEntries(entries);
}

function extractSkillsHeuristic(text: string): ExtractedSkill[] {
  const found: ExtractedSkill[] = [];
  const seen = new Set<string>();
  for (const entry of SKILL_TAXONOMY) {
    const candidates = [entry.canonical, ...entry.variants];
    for (const candidate of candidates) {
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i");
      const match = re.exec(text);
      if (match) {
        if (seen.has(entry.canonical)) break;
        seen.add(entry.canonical);
        const snippetStart = Math.max(0, match.index - 40);
        const snippetEnd = Math.min(text.length, match.index + candidate.length + 40);
        found.push({
          skillName: entry.canonical,
          category: entry.category,
          evidenceSnippet: text.slice(snippetStart, snippetEnd).replace(/\s+/g, " ").trim(),
        });
        break;
      }
    }
  }
  return found;
}

function heuristicExtractCandidate(text: string): ExtractedCandidate {
  const education: string[] = [];
  for (const { pattern } of EDUCATION_PATTERNS) {
    const match = text.match(pattern);
    if (match) education.push(match[0].replace(/\s+/g, " ").trim().slice(0, 80));
  }

  const certifications = Array.from(
    text.matchAll(/certified[^\n,.]{0,60}|certification[^\n,.]{0,60}/gi),
  )
    .map((m) => m[0].replace(/\s+/g, " ").trim())
    .slice(0, 5);

  const experienceEntries = extractExperienceEntriesHeuristic(text);
  const internshipOnly = experienceEntries.length > 0 && experienceEntries.every((e) => e.isInternship);

  let currentRole = guessCurrentRole(text);
  if (!currentRole && experienceEntries[0]?.title) {
    currentRole = experienceEntries[0].title;
  }
  if (internshipOnly && currentRole && !INTERN_LABEL_RE.test(currentRole)) {
    currentRole = `${currentRole} (Intern)`;
  }

  return {
    name: guessName(text),
    email: text.match(EMAIL_RE)?.[0] ?? null,
    phone: text.match(PHONE_RE)?.[0]?.trim() ?? null,
    location: null,
    linkedinUrl: normalizeUrl(text.match(LINKEDIN_RE)?.[0] ?? null),
    githubUrl: normalizeUrl(text.match(GITHUB_RE)?.[0] ?? null),
    portfolioUrl: null,
    currentRole,
    totalYearsExperience: estimateYearsExperience(text, experienceEntries),
    education,
    certifications,
    skills: extractSkillsHeuristic(text),
    experiences: experienceEntries.map((e) => ({
      title: e.title,
      company: e.company,
      startDate: e.startDate,
      endDate: e.endDate,
      description: e.description,
    })),
    source: "heuristic",
  };
}

export async function extractCandidateProfile(resumeText: string): Promise<ExtractedCandidate> {
  const heuristic = heuristicExtractCandidate(resumeText);

  if (!(await isAiConfigured())) return heuristic;

  const truncated = resumeText.slice(0, 8000);
  const result = await chatJSON<unknown>({
    system: `You extract structured candidate information from resume text. Respond with ONLY a JSON object matching:
{
  "name": string|null, "email": string|null, "phone": string|null, "location": string|null,
  "linkedinUrl": string|null, "githubUrl": string|null, "portfolioUrl": string|null,
  "currentRole": string|null, "totalYearsExperience": number|null,
  "education": string[], "certifications": string[], "skills": string[],
  "experiences": [{"title": string|null, "company": string|null, "startDate": string|null, "endDate": string|null, "description": string|null}]
}
Rules:
- Do NOT infer or output gender, age, religion, ethnicity, marital status, disability status, or a photograph description — leave them out entirely, they are never part of the schema.
- "skills" should be a flat list of technical skills, tools, frameworks, and platforms actually mentioned.
- totalYearsExperience is your best numeric estimate of total professional experience in years.
- If information is not present, use null (or an empty array for list fields).`,
    user: `Resume text:\n${truncated}`,
    maxTokens: 2000,
  });

  const parsed = CandidateSchema.safeParse(result);
  if (!parsed.success) return heuristic;

  const skills: ExtractedSkill[] = (parsed.data.skills ?? []).map((s) => {
    const normalized = normalizeSkill(s);
    const evidence = heuristic.skills.find((h) => h.skillName === normalized.canonical)?.evidenceSnippet;
    return { skillName: normalized.canonical, category: normalized.category, evidenceSnippet: evidence };
  });

  return {
    name: parsed.data.name ?? heuristic.name,
    email: parsed.data.email ?? heuristic.email,
    phone: parsed.data.phone ?? heuristic.phone,
    location: parsed.data.location ?? heuristic.location,
    linkedinUrl: parsed.data.linkedinUrl ?? heuristic.linkedinUrl,
    githubUrl: parsed.data.githubUrl ?? heuristic.githubUrl,
    portfolioUrl: parsed.data.portfolioUrl ?? heuristic.portfolioUrl,
    currentRole: parsed.data.currentRole ?? heuristic.currentRole,
    totalYearsExperience: parsed.data.totalYearsExperience ?? heuristic.totalYearsExperience,
    education: parsed.data.education?.length ? parsed.data.education : heuristic.education,
    certifications: parsed.data.certifications?.length ? parsed.data.certifications : heuristic.certifications,
    skills: skills.length ? skills : heuristic.skills,
    experiences: (parsed.data.experiences ?? []).map((e) => ({
      title: e.title ?? null,
      company: e.company ?? null,
      startDate: e.startDate ?? null,
      endDate: e.endDate ?? null,
      description: e.description ?? null,
    })),
    source: "ai",
  };
}
