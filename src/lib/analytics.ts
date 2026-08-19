import { db } from "@/lib/db";

const EXPERIENCE_BUCKETS: Array<{ label: string; min: number; max: number }> = [
  { label: "0-1 yrs", min: 0, max: 1 },
  { label: "1-3 yrs", min: 1, max: 3 },
  { label: "3-5 yrs", min: 3, max: 5 },
  { label: "5-8 yrs", min: 5, max: 8 },
  { label: "8+ yrs", min: 8, max: Infinity },
];

export async function getAnalytics(jobId: string | null) {
  const candidateWhere = jobId ? { screeningJobId: jobId } : {};
  const resumeWhere = jobId ? { screeningJobId: jobId } : {};

  const [resumeStatusCounts, candidates, scores, skillCounts, requirements] = await Promise.all([
    db.resume.groupBy({ by: ["status"], where: resumeWhere, _count: { _all: true } }),
    db.candidate.findMany({ where: candidateWhere, select: { id: true, totalYearsExperience: true } }),
    db.candidateScore.findMany({
      where: jobId ? { screeningJobId: jobId } : {},
      select: { overallScore: true, recommendation: true },
    }),
    db.candidateSkill.groupBy({
      by: ["normalizedSkill"],
      where: { candidate: candidateWhere },
      _count: { _all: true },
    }),
    db.jobRequirement.findMany({
      where: jobId ? { screeningJobId: jobId } : {},
      select: { type: true, category: true, label: true },
      distinct: ["label"],
    }),
  ]);

  const totalResumes = resumeStatusCounts.reduce((sum, r) => sum + r._count._all, 0);
  const resumeStatusMap: Record<string, number> = {};
  for (const r of resumeStatusCounts) resumeStatusMap[r.status] = r._count._all;

  const totalCandidates = candidates.length;
  const averageScore = scores.length
    ? Math.round(scores.reduce((sum, s) => sum + s.overallScore, 0) / scores.length)
    : 0;

  const recommendationCounts: Record<string, number> = {
    STRONG_MATCH: 0,
    GOOD_MATCH: 0,
    POTENTIAL_MATCH: 0,
    WEAK_MATCH: 0,
    NOT_A_MATCH: 0,
  };
  for (const s of scores) recommendationCounts[s.recommendation]++;

  const experienceDistribution = EXPERIENCE_BUCKETS.map((bucket) => ({
    label: bucket.label,
    count: candidates.filter(
      (c) =>
        c.totalYearsExperience != null &&
        c.totalYearsExperience >= bucket.min &&
        c.totalYearsExperience < bucket.max,
    ).length,
  }));

  const mostCommonSkills = skillCounts
    .map((s) => ({ skill: s.normalizedSkill, count: s._count._all }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const skillCountMap = new Map(skillCounts.map((s) => [s.normalizedSkill, s._count._all]));
  const requiredSkillReqs = requirements.filter((r) => r.category === "SKILL");
  const skillAvailability = requiredSkillReqs
    .map((r) => ({
      skill: r.label,
      type: r.type,
      percent: totalCandidates === 0 ? 0 : Math.round(((skillCountMap.get(r.label) ?? 0) / totalCandidates) * 100),
    }))
    .sort((a, b) => b.percent - a.percent);

  const missingSkills = skillAvailability
    .filter((s) => s.type === "MUST_HAVE")
    .filter((s) => s.percent < 60)
    .sort((a, b) => a.percent - b.percent)
    .slice(0, 8);

  return {
    totalResumes,
    resumeStatusCounts: resumeStatusMap,
    totalCandidates,
    averageScore,
    recommendationCounts,
    experienceDistribution,
    mostCommonSkills,
    skillAvailability,
    missingSkills,
  };
}
