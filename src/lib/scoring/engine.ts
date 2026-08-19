import { normalizeSkill } from "@/lib/skills-taxonomy";
import { recommendationForScore, type RecommendationKey, type ScoringWeights } from "@/lib/constants";
import { ACHIEVEMENT_KEYWORDS, seniorityRank, tokenOverlapScore } from "@/lib/scoring/shared";

export interface RequirementInput {
  type: "MUST_HAVE" | "NICE_TO_HAVE";
  category: "SKILL" | "EXPERIENCE" | "EDUCATION" | "ROLE" | "CERTIFICATION";
  label: string;
}

export interface CandidateSkillInput {
  skillName: string;
  category: string;
  evidenceSnippet?: string | null;
}

export interface CandidateExperienceInput {
  title: string | null;
  company: string | null;
  description: string | null;
}

export interface ScoringInput {
  jobTitle: string;
  requirements: RequirementInput[];
  experienceRequiredText: string | null;
  minEducation: string | null;
  weights: ScoringWeights;
  candidate: {
    currentRole: string | null;
    totalYearsExperience: number | null;
    relevantYearsExperience: number | null;
    education: string[];
    skills: CandidateSkillInput[];
    experiences: CandidateExperienceInput[];
  };
}

export interface MatchedRequirement {
  label: string;
  type: "MUST_HAVE" | "NICE_TO_HAVE";
  category: string;
  matched: boolean;
  evidence: string | null;
}

export interface ScoringResult {
  overallScore: number;
  skillsScore: number;
  experienceScore: number;
  roleScore: number;
  projectScore: number;
  educationScore: number;
  seniorityScore: number;
  niceToHaveScore: number;
  mustHaveMatched: number;
  mustHaveTotal: number;
  mustHavePenalty: number;
  strengths: string[];
  missing: string[];
  matchedRequirements: MatchedRequirement[];
  evidence: Record<string, string>;
  recommendation: RecommendationKey;
}

const EDUCATION_LEVELS: Array<{ rank: number; keywords: RegExp }> = [
  { rank: 3, keywords: /ph\.?d/i },
  { rank: 2, keywords: /\bmaster\b|\bm\.?tech\b|\bm\.?sc\b|\bmba\b/i },
  { rank: 1, keywords: /\bbachelor\b|\bb\.?tech\b|\bb\.?sc\b|\bb\.?e\.?\b/i },
];

function educationRank(text: string): number {
  for (const level of EDUCATION_LEVELS) {
    if (level.keywords.test(text)) return level.rank;
  }
  return 0;
}

function parseExperienceRequirement(text: string | null): number | null {
  if (!text) return null;
  const match = text.match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : null;
}

function skillMatches(candidateSkills: CandidateSkillInput[], requirementLabel: string): CandidateSkillInput | null {
  const target = normalizeSkill(requirementLabel).canonical.toLowerCase();
  return candidateSkills.find((s) => normalizeSkill(s.skillName).canonical.toLowerCase() === target) ?? null;
}

export function scoreCandidate(input: ScoringInput): ScoringResult {
  const { requirements, candidate, weights } = input;
  const mustHaveSkillReqs = requirements.filter((r) => r.type === "MUST_HAVE" && r.category === "SKILL");
  const niceToHaveSkillReqs = requirements.filter((r) => r.type === "NICE_TO_HAVE" && r.category === "SKILL");

  const strengths: string[] = [];
  const missing: string[] = [];
  const matchedRequirements: MatchedRequirement[] = [];
  const evidence: Record<string, string> = {};

  // --- Skills (must-have) ---
  let mustHaveMatched = 0;
  for (const req of mustHaveSkillReqs) {
    const match = skillMatches(candidate.skills, req.label);
    if (match) {
      mustHaveMatched++;
      strengths.push(`Has must-have skill: ${req.label}`);
      if (match.evidenceSnippet) evidence[req.label] = match.evidenceSnippet;
    } else {
      missing.push(`No ${req.label} experience`);
    }
    matchedRequirements.push({
      label: req.label,
      type: "MUST_HAVE",
      category: "SKILL",
      matched: !!match,
      evidence: match?.evidenceSnippet ?? null,
    });
  }
  const mustHaveTotal = mustHaveSkillReqs.length;
  const skillsScore = mustHaveTotal === 0 ? 100 : Math.round((mustHaveMatched / mustHaveTotal) * 100);

  // --- Nice-to-have skills ---
  let niceMatched = 0;
  for (const req of niceToHaveSkillReqs) {
    const match = skillMatches(candidate.skills, req.label);
    if (match) {
      niceMatched++;
      strengths.push(`Bonus skill: ${req.label}`);
      if (match.evidenceSnippet) evidence[req.label] = match.evidenceSnippet;
    }
    matchedRequirements.push({
      label: req.label,
      type: "NICE_TO_HAVE",
      category: "SKILL",
      matched: !!match,
      evidence: match?.evidenceSnippet ?? null,
    });
  }
  const niceToHaveScore = niceToHaveSkillReqs.length === 0 ? 100 : Math.round((niceMatched / niceToHaveSkillReqs.length) * 100);

  // --- Experience ---
  const requiredYears = parseExperienceRequirement(input.experienceRequiredText);
  const candidateYears = candidate.relevantYearsExperience ?? candidate.totalYearsExperience ?? null;
  let experienceScore: number;
  if (candidateYears == null) {
    experienceScore = 50;
  } else if (requiredYears != null && requiredYears > 0) {
    experienceScore = Math.round(Math.min(100, (candidateYears / requiredYears) * 100));
    if (candidateYears >= requiredYears) {
      strengths.push(`${candidateYears} years of experience (meets ${input.experienceRequiredText} requirement)`);
    } else {
      missing.push(`Only ${candidateYears} years of experience vs. ${input.experienceRequiredText} required`);
    }
  } else {
    experienceScore = Math.round(Math.min(100, (candidateYears / 6) * 100));
    if (candidateYears > 0) strengths.push(`${candidateYears} years of relevant experience`);
  }

  // --- Role alignment ---
  const roleReq = requirements.find((r) => r.category === "ROLE");
  const roleTarget = roleReq?.label ?? input.jobTitle;
  let roleScore = 40;
  if (candidate.currentRole) {
    roleScore = Math.round(tokenOverlapScore(candidate.currentRole, roleTarget) * 100);
    if (roleScore >= 50) strengths.push(`Relevant title: ${candidate.currentRole}`);
  } else if (candidate.experiences.length > 0) {
    const best = Math.max(
      ...candidate.experiences.map((e) => tokenOverlapScore(e.title ?? "", roleTarget)),
    );
    roleScore = Math.round(best * 100);
  }
  if (roleScore < 30) missing.push(`Title doesn't closely match ${roleTarget}`);

  // --- Project relevance ---
  const allSkillLabels = [...mustHaveSkillReqs, ...niceToHaveSkillReqs].map((r) => r.label);
  const experienceText = candidate.experiences.map((e) => e.description ?? "").join(" ");
  let projectRatio = 0;
  if (allSkillLabels.length > 0 && experienceText) {
    let hits = 0;
    for (const label of allSkillLabels) {
      const target = normalizeSkill(label).canonical.toLowerCase();
      if (experienceText.toLowerCase().includes(target)) hits++;
    }
    projectRatio = hits / allSkillLabels.length;
  }
  const achievementHits = ACHIEVEMENT_KEYWORDS.filter((kw) =>
    experienceText.toLowerCase().includes(kw),
  ).length;
  const projectScore = Math.round(
    Math.min(100, projectRatio * 80 + Math.min(achievementHits, 4) * 5),
  );
  if (projectScore >= 60) strengths.push("Project experience applies required skills directly");

  // --- Education ---
  const requiredEducationRank = input.minEducation ? educationRank(input.minEducation) : 0;
  const candidateEducationRank = Math.max(0, ...candidate.education.map(educationRank));
  let educationScore: number;
  if (requiredEducationRank === 0) {
    educationScore = candidateEducationRank > 0 ? 80 : 50;
  } else if (candidateEducationRank >= requiredEducationRank) {
    educationScore = 100;
    strengths.push(`Education meets requirement (${input.minEducation})`);
  } else {
    const gap = requiredEducationRank - candidateEducationRank;
    educationScore = Math.max(0, 60 - (gap - 1) * 30);
    missing.push(`Education below required ${input.minEducation}`);
  }

  // --- Seniority ---
  const jobRank = seniorityRank(roleTarget) ?? (requiredYears != null ? Math.min(5, Math.max(1, Math.round(requiredYears / 2) + 1)) : null);
  const candidateRank = seniorityRank(candidate.currentRole) ?? (candidateYears != null ? Math.min(5, Math.max(1, Math.round(candidateYears / 2) + 1)) : null);
  let seniorityScore = 70;
  if (jobRank != null && candidateRank != null) {
    const diff = Math.abs(jobRank - candidateRank);
    seniorityScore = diff === 0 ? 100 : diff === 1 ? 75 : diff === 2 ? 50 : 25;
  }

  const weighted =
    (skillsScore * weights.skills +
      experienceScore * weights.experience +
      roleScore * weights.role +
      projectScore * weights.projects +
      educationScore * weights.education +
      seniorityScore * weights.seniority +
      niceToHaveScore * weights.niceToHave) /
    100;

  const missingMustHaveCount = mustHaveTotal - mustHaveMatched;
  const mustHavePenalty = Math.min(30, missingMustHaveCount * 4);
  const overallScore = Math.round(Math.max(0, Math.min(100, weighted - mustHavePenalty)));

  return {
    overallScore,
    skillsScore,
    experienceScore,
    roleScore,
    projectScore,
    educationScore,
    seniorityScore,
    niceToHaveScore,
    mustHaveMatched,
    mustHaveTotal,
    mustHavePenalty,
    strengths: strengths.slice(0, 8),
    missing: missing.slice(0, 8),
    matchedRequirements,
    evidence,
    recommendation: recommendationForScore(overallScore),
  };
}
