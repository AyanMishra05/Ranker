export interface ScoringWeights {
  skills: number;
  experience: number;
  role: number;
  projects: number;
  education: number;
  seniority: number;
  niceToHave: number;
  [key: string]: number;
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  skills: 30,
  experience: 25,
  role: 15,
  projects: 10,
  education: 10,
  seniority: 5,
  niceToHave: 5,
};

export const SCORING_WEIGHT_LABELS: Record<keyof ScoringWeights, string> = {
  skills: "Skills Match",
  experience: "Relevant Experience",
  role: "Job Title / Role Alignment",
  projects: "Project Relevance",
  education: "Education / Certifications",
  seniority: "Seniority Match",
  niceToHave: "Additional / Nice-to-have Skills",
};

export const RECOMMENDATION_META = {
  STRONG_MATCH: { label: "Strong Match", emoji: "🟢", min: 85 },
  GOOD_MATCH: { label: "Good Match", emoji: "🟢", min: 70 },
  POTENTIAL_MATCH: { label: "Potential Match", emoji: "🟡", min: 55 },
  WEAK_MATCH: { label: "Weak Match", emoji: "🟠", min: 35 },
  NOT_A_MATCH: { label: "Not a Match", emoji: "🔴", min: 0 },
} as const;

export type RecommendationKey = keyof typeof RECOMMENDATION_META;

export function recommendationForScore(score: number): RecommendationKey {
  if (score >= RECOMMENDATION_META.STRONG_MATCH.min) return "STRONG_MATCH";
  if (score >= RECOMMENDATION_META.GOOD_MATCH.min) return "GOOD_MATCH";
  if (score >= RECOMMENDATION_META.POTENTIAL_MATCH.min) return "POTENTIAL_MATCH";
  if (score >= RECOMMENDATION_META.WEAK_MATCH.min) return "WEAK_MATCH";
  return "NOT_A_MATCH";
}

export const SUPPORTED_RESUME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB ?? 15);

export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? "./uploads";

export const TALENT_POOL_BUCKET = "talent-pool";

export const JOB_TITLE_PRESETS = [
  "Data Engineer",
  "Full Stack Developer",
  "Product Manager",
  "Data Analyst",
  "Software Engineer",
  "DevOps Engineer",
  "Backend Engineer",
  "Frontend Engineer",
  "Machine Learning Engineer",
  "QA Engineer",
] as const;

export const PROTECTED_CHARACTERISTICS_NOTE =
  "Candidate rankings are based on job-related qualifications and experience. Protected characteristics are excluded from scoring. AI ranking is decision support, not an automatic hiring decision.";
