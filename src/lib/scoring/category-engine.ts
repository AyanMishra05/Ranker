import { normalizeSkill } from "@/lib/skills-taxonomy";
import { CATEGORY_SIGNALS, type TechCategoryKey } from "@/lib/categorization/category-taxonomy";
import { ACHIEVEMENT_KEYWORDS, seniorityRank } from "@/lib/scoring/shared";

export interface CategoryCandidateSkillInput {
  skillName: string;
  evidenceSnippet?: string | null;
}

export interface CategoryCandidateExperienceInput {
  title: string | null;
  company: string | null;
  description: string | null;
}

export interface CategoryScoringInput {
  category: TechCategoryKey;
  candidate: {
    currentRole: string | null;
    totalYearsExperience: number | null;
    skills: CategoryCandidateSkillInput[];
    experiences: CategoryCandidateExperienceInput[];
  };
}

export interface CategoryScoreResult {
  overallScore: number;
  skillDepthScore: number;
  projectScore: number;
  experienceScore: number;
  breadthScore: number;
  seniorityScore: number;
  consistencyScore: number;
  strengths: string[];
  gaps: string[];
}

const WEIGHTS = {
  skillDepth: 25,
  project: 20,
  experience: 20,
  breadth: 15,
  seniority: 10,
  consistency: 10,
};

function experienceCurveScore(years: number | null): number {
  if (years == null) return 40;
  if (years < 1) return 20 + years * 15;
  if (years < 3) return 35 + ((years - 1) / 2) * 20;
  if (years < 5) return 55 + ((years - 3) / 2) * 20;
  if (years < 8) return 75 + ((years - 5) / 3) * 15;
  return 100;
}

function seniorityCurveScore(rank: number | null): number {
  if (rank == null) return 50;
  return { 1: 40, 2: 55, 3: 70, 4: 85, 5: 100 }[rank] ?? 50;
}

export function scoreCandidateForCategory(input: CategoryScoringInput): CategoryScoreResult {
  const { candidate, category } = input;
  const signal = CATEGORY_SIGNALS[category];
  const strengths: string[] = [];
  const gaps: string[] = [];

  const candidateSkillMap = new Map(
    candidate.skills.map((s) => [normalizeSkill(s.skillName).canonical, s] as const),
  );
  const experienceText = candidate.experiences.map((e) => (e.description ?? "").toLowerCase()).join(" ");

  let matchedCount = 0;
  let evidencedCount = 0;
  for (const skill of signal.skills) {
    const match = candidateSkillMap.get(skill);
    if (!match) {
      gaps.push(`No demonstrated ${skill} experience`);
      continue;
    }
    matchedCount++;
    // Evidence must come from an actual experience/project description, not
    // just `evidenceSnippet` (which often just echoes the flat skills line).
    const hasEvidence = experienceText.includes(skill.toLowerCase());
    if (hasEvidence) {
      evidencedCount++;
      strengths.push(`Demonstrated ${skill} experience`);
    } else {
      strengths.push(`Lists ${skill}`);
    }
  }

  const signalSize = Math.max(1, signal.skills.length);
  const breadthScore = Math.round(Math.min(100, (matchedCount / signalSize) * 100));
  const skillDepthScore = Math.round(
    Math.min(100, (evidencedCount / Math.max(3, signalSize * 0.5)) * 100),
  );
  const consistencyScore = matchedCount === 0 ? 70 : Math.round((evidencedCount / matchedCount) * 100);

  let projectRatio = 0;
  if (signal.skills.length > 0 && experienceText) {
    const hits = signal.skills.filter((skill) => experienceText.includes(skill.toLowerCase())).length;
    projectRatio = hits / signal.skills.length;
  }
  const achievementHits = ACHIEVEMENT_KEYWORDS.filter((kw) => experienceText.includes(kw)).length;
  const projectScore = Math.round(Math.min(100, projectRatio * 80 + Math.min(achievementHits, 4) * 5));
  if (projectScore >= 60) strengths.push("Project/work experience directly applies category-relevant skills");

  const experienceScore = Math.round(experienceCurveScore(candidate.totalYearsExperience));
  if (candidate.totalYearsExperience != null) {
    strengths.push(`${candidate.totalYearsExperience} years of professional experience`);
  }

  const rank = seniorityRank(candidate.currentRole) ?? seniorityRank(candidate.experiences[0]?.title ?? null);
  const seniorityScore = Math.round(seniorityCurveScore(rank));

  const overallScore = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        (skillDepthScore * WEIGHTS.skillDepth +
          projectScore * WEIGHTS.project +
          experienceScore * WEIGHTS.experience +
          breadthScore * WEIGHTS.breadth +
          seniorityScore * WEIGHTS.seniority +
          consistencyScore * WEIGHTS.consistency) /
          100,
      ),
    ),
  );

  return {
    overallScore,
    skillDepthScore,
    projectScore,
    experienceScore,
    breadthScore,
    seniorityScore,
    consistencyScore,
    strengths: strengths.slice(0, 8),
    gaps: gaps.slice(0, 8),
  };
}
