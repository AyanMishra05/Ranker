import { db } from "@/lib/db";
import { readResumeFile } from "@/lib/storage";
import { extractTextFromFile, TextExtractionError } from "@/lib/parsing/extract-text";
import { extractCandidateProfile } from "@/lib/ai/extract-candidate";
import { extractJobRequirements } from "@/lib/ai/extract-jd";
import { categorizeCandidate } from "@/lib/ai/categorize-candidate";
import { generateCategoryExplanation } from "@/lib/ai/explain-category";
import { scoreCandidate, type RequirementInput } from "@/lib/scoring/engine";
import { scoreCandidateForCategory } from "@/lib/scoring/category-engine";
import { generateExplanation } from "@/lib/ai/explain";
import { getScoringWeights } from "@/lib/settings";
import { mapLimit } from "@/lib/queue/concurrency";
import type { Resume, SkillCategory } from "@/generated/prisma/client";

const CONCURRENCY = 3;

async function touchProcessingJob(
  processingJobId: string,
  data: { processedItems?: number; failedItems?: number; currentItemLabel?: string },
) {
  await db.processingJob.update({
    where: { id: processingJobId },
    data: {
      ...(data.processedItems ? { processedItems: { increment: data.processedItems } } : {}),
      ...(data.failedItems ? { failedItems: { increment: data.failedItems } } : {}),
      ...(data.currentItemLabel ? { currentItemLabel: data.currentItemLabel } : {}),
    },
  });
}

/**
 * Shared by the JD pipeline and the talent-pool pipeline: reads the file,
 * extracts text, runs candidate-profile extraction, and persists the
 * Candidate + skills + experiences. `resume.screeningJobId` is carried
 * through as-is (null for talent-pool uploads), which is the only thing
 * that differs between the two callers at this stage.
 */
async function parseAndCreateCandidate(resume: Resume) {
  const buffer = await readResumeFile(resume.storedPath);
  const { text } = await extractTextFromFile(buffer, resume.fileType);

  await db.resume.update({
    where: { id: resume.id },
    data: { rawText: text, status: "PARSING" },
  });

  const extracted = await extractCandidateProfile(text);

  return db.candidate.create({
    data: {
      resumeId: resume.id,
      screeningJobId: resume.screeningJobId,
      name: extracted.name,
      email: extracted.email,
      phone: extracted.phone,
      location: extracted.location,
      linkedinUrl: extracted.linkedinUrl,
      githubUrl: extracted.githubUrl,
      portfolioUrl: extracted.portfolioUrl,
      currentRole: extracted.currentRole,
      totalYearsExperience: extracted.totalYearsExperience,
      relevantYearsExperience: extracted.totalYearsExperience,
      educationJson: extracted.education,
      certificationsJson: extracted.certifications,
      skills: {
        create: extracted.skills.map((s) => ({
          skillName: s.skillName,
          normalizedSkill: s.skillName,
          category: s.category as SkillCategory,
          evidenceSnippet: s.evidenceSnippet,
        })),
      },
      experiences: {
        create: extracted.experiences.map((e) => ({
          title: e.title,
          company: e.company,
          startDate: e.startDate,
          endDate: e.endDate,
          description: e.description,
        })),
      },
    },
  });
}

function resumeFailureMessage(err: unknown): string {
  return err instanceof TextExtractionError
    ? err.message
    : err instanceof Error
      ? err.message
      : "Unknown processing error";
}

async function scoreAndPersist(
  candidateRecordId: string,
  screeningJobId: string,
  jobTitle: string,
  requirements: RequirementInput[],
  experienceRequiredText: string | null,
  minEducation: string | null,
) {
  const weights = await getScoringWeights();
  const candidate = await db.candidate.findUniqueOrThrow({
    where: { id: candidateRecordId },
    include: { skills: true, experiences: true },
  });

  const result = scoreCandidate({
    jobTitle,
    requirements,
    experienceRequiredText,
    minEducation,
    weights,
    candidate: {
      currentRole: candidate.currentRole,
      totalYearsExperience: candidate.totalYearsExperience,
      relevantYearsExperience: candidate.relevantYearsExperience,
      education: (candidate.educationJson as string[] | null) ?? [],
      skills: candidate.skills.map((s) => ({
        skillName: s.skillName,
        category: s.category,
        evidenceSnippet: s.evidenceSnippet,
      })),
      experiences: candidate.experiences.map((e) => ({
        title: e.title,
        company: e.company,
        description: e.description,
      })),
    },
  });

  const explanation = await generateExplanation(candidate.name, jobTitle, result);

  await db.candidateScore.upsert({
    where: { candidateId: candidateRecordId },
    create: {
      candidateId: candidateRecordId,
      screeningJobId,
      overallScore: result.overallScore,
      skillsScore: result.skillsScore,
      experienceScore: result.experienceScore,
      roleScore: result.roleScore,
      projectScore: result.projectScore,
      educationScore: result.educationScore,
      seniorityScore: result.seniorityScore,
      niceToHaveScore: result.niceToHaveScore,
      mustHaveMatched: result.mustHaveMatched,
      mustHaveTotal: result.mustHaveTotal,
      strengths: result.strengths,
      missing: result.missing,
      matchedRequirements: JSON.parse(JSON.stringify(result.matchedRequirements)),
      evidence: result.evidence,
      recommendation: result.recommendation,
      explanation,
    },
    update: {
      overallScore: result.overallScore,
      skillsScore: result.skillsScore,
      experienceScore: result.experienceScore,
      roleScore: result.roleScore,
      projectScore: result.projectScore,
      educationScore: result.educationScore,
      seniorityScore: result.seniorityScore,
      niceToHaveScore: result.niceToHaveScore,
      mustHaveMatched: result.mustHaveMatched,
      mustHaveTotal: result.mustHaveTotal,
      strengths: result.strengths,
      missing: result.missing,
      matchedRequirements: JSON.parse(JSON.stringify(result.matchedRequirements)),
      evidence: result.evidence,
      recommendation: result.recommendation,
      explanation,
      computedAt: new Date(),
    },
  });

  await db.recruiterDecision.upsert({
    where: { candidateId: candidateRecordId },
    create: { candidateId: candidateRecordId },
    update: {},
  });
}

async function categorizeAndScorePersist(candidateRecordId: string) {
  const candidate = await db.candidate.findUniqueOrThrow({
    where: { id: candidateRecordId },
    include: { skills: true, experiences: true },
  });

  const profile = {
    currentRole: candidate.currentRole,
    totalYearsExperience: candidate.totalYearsExperience,
    skills: candidate.skills.map((s) => ({ skillName: s.skillName, evidenceSnippet: s.evidenceSnippet })),
    experiences: candidate.experiences.map((e) => ({
      title: e.title,
      company: e.company,
      description: e.description,
    })),
  };

  const categorization = await categorizeCandidate(profile);
  const scoreResult = scoreCandidateForCategory({ category: categorization.primaryCategory, candidate: profile });
  const explanation = await generateCategoryExplanation(candidate.name, categorization.primaryCategory, scoreResult);

  await db.candidateCategory.upsert({
    where: { candidateId: candidateRecordId },
    create: {
      candidateId: candidateRecordId,
      primaryCategory: categorization.primaryCategory,
      primaryConfidence: categorization.primaryConfidence,
      secondaryCategories: JSON.parse(JSON.stringify(categorization.secondaryCategories)),
      reasoning: categorization.reasoning,
    },
    update: {
      primaryCategory: categorization.primaryCategory,
      primaryConfidence: categorization.primaryConfidence,
      secondaryCategories: JSON.parse(JSON.stringify(categorization.secondaryCategories)),
      reasoning: categorization.reasoning,
    },
  });

  await db.candidateCategoryScore.upsert({
    where: { candidateId: candidateRecordId },
    create: {
      candidateId: candidateRecordId,
      category: categorization.primaryCategory,
      overallScore: scoreResult.overallScore,
      skillDepthScore: scoreResult.skillDepthScore,
      projectScore: scoreResult.projectScore,
      experienceScore: scoreResult.experienceScore,
      breadthScore: scoreResult.breadthScore,
      seniorityScore: scoreResult.seniorityScore,
      consistencyScore: scoreResult.consistencyScore,
      strengths: scoreResult.strengths,
      gaps: scoreResult.gaps,
      explanation,
    },
    update: {
      category: categorization.primaryCategory,
      overallScore: scoreResult.overallScore,
      skillDepthScore: scoreResult.skillDepthScore,
      projectScore: scoreResult.projectScore,
      experienceScore: scoreResult.experienceScore,
      breadthScore: scoreResult.breadthScore,
      seniorityScore: scoreResult.seniorityScore,
      consistencyScore: scoreResult.consistencyScore,
      strengths: scoreResult.strengths,
      gaps: scoreResult.gaps,
      explanation,
      computedAt: new Date(),
    },
  });

  await db.recruiterDecision.upsert({
    where: { candidateId: candidateRecordId },
    create: { candidateId: candidateRecordId },
    update: {},
  });
}

export async function processResumeParsingJob(processingJobId: string): Promise<void> {
  const processingJob = await db.processingJob.findUnique({
    where: { id: processingJobId },
    include: { screeningJob: { include: { requirements: true } } },
  });
  if (!processingJob?.screeningJob) return;

  const { screeningJob } = processingJob;
  const requirements: RequirementInput[] = screeningJob.requirements.map((r) => ({
    type: r.type,
    category: r.category,
    label: r.label,
  }));

  await db.processingJob.update({
    where: { id: processingJobId },
    data: { status: "RUNNING", startedAt: new Date() },
  });

  const pending = await db.resume.findMany({
    where: { screeningJobId: screeningJob.id, status: "PENDING" },
  });

  await mapLimit(pending, CONCURRENCY, async (resume) => {
    await touchProcessingJob(processingJobId, { currentItemLabel: resume.originalFilename });
    try {
      const candidate = await parseAndCreateCandidate(resume);

      await scoreAndPersist(
        candidate.id,
        screeningJob.id,
        screeningJob.title,
        requirements,
        screeningJob.experienceRequired,
        screeningJob.minEducation,
      );

      await db.resume.update({ where: { id: resume.id }, data: { status: "PARSED" } });
      await touchProcessingJob(processingJobId, { processedItems: 1 });
    } catch (err) {
      await db.resume.update({
        where: { id: resume.id },
        data: { status: "FAILED", errorMessage: resumeFailureMessage(err) },
      });
      await touchProcessingJob(processingJobId, { failedItems: 1 });
    }
  });

  const finalJob = await db.processingJob.findUnique({ where: { id: processingJobId } });
  await db.processingJob.update({
    where: { id: processingJobId },
    data: {
      status: (finalJob?.failedItems ?? 0) > 0 ? "COMPLETED_WITH_ERRORS" : "COMPLETED",
      finishedAt: new Date(),
      currentItemLabel: null,
    },
  });
  await db.screeningJob.update({ where: { id: screeningJob.id }, data: { status: "READY" } });
}

export async function processRescoreJob(processingJobId: string): Promise<void> {
  const processingJob = await db.processingJob.findUnique({
    where: { id: processingJobId },
    include: { screeningJob: { include: { requirements: true } } },
  });
  if (!processingJob?.screeningJob) return;

  const { screeningJob } = processingJob;
  const requirements: RequirementInput[] = screeningJob.requirements.map((r) => ({
    type: r.type,
    category: r.category,
    label: r.label,
  }));

  await db.processingJob.update({
    where: { id: processingJobId },
    data: { status: "RUNNING", startedAt: new Date() },
  });

  const candidates = await db.candidate.findMany({ where: { screeningJobId: screeningJob.id } });

  await mapLimit(candidates, CONCURRENCY, async (candidate) => {
    await touchProcessingJob(processingJobId, { currentItemLabel: candidate.name ?? candidate.id });
    try {
      await scoreAndPersist(
        candidate.id,
        screeningJob.id,
        screeningJob.title,
        requirements,
        screeningJob.experienceRequired,
        screeningJob.minEducation,
      );
      await touchProcessingJob(processingJobId, { processedItems: 1 });
    } catch {
      await touchProcessingJob(processingJobId, { failedItems: 1 });
    }
  });

  await db.processingJob.update({
    where: { id: processingJobId },
    data: { status: "COMPLETED", finishedAt: new Date(), currentItemLabel: null },
  });
}

export async function regenerateJobRequirements(screeningJobId: string): Promise<void> {
  const job = await db.screeningJob.findUniqueOrThrow({ where: { id: screeningJobId } });
  const result = await extractJobRequirements(job.title, job.jobDescription);

  await db.$transaction([
    db.jobRequirement.deleteMany({ where: { screeningJobId } }),
    db.jobRequirement.createMany({
      data: result.requirements.map((r) => ({
        screeningJobId,
        type: r.type,
        category: r.category,
        label: r.label,
        normalizedKey: r.label.toLowerCase(),
      })),
    }),
    db.screeningJob.update({
      where: { id: screeningJobId },
      data: { experienceRequired: result.experienceRequired ?? job.experienceRequired },
    }),
  ]);
}

// --- Talent pool (JD-independent) pipeline ---

export async function processTalentPoolAnalysisJob(processingJobId: string): Promise<void> {
  const processingJob = await db.processingJob.findUnique({ where: { id: processingJobId } });
  if (!processingJob) return;

  await db.processingJob.update({
    where: { id: processingJobId },
    data: { status: "RUNNING", startedAt: new Date() },
  });

  const pending = await db.resume.findMany({
    where: { screeningJobId: null, status: "PENDING" },
  });

  await mapLimit(pending, CONCURRENCY, async (resume) => {
    await touchProcessingJob(processingJobId, { currentItemLabel: resume.originalFilename });
    try {
      const candidate = await parseAndCreateCandidate(resume);
      await categorizeAndScorePersist(candidate.id);

      await db.resume.update({ where: { id: resume.id }, data: { status: "PARSED" } });
      await touchProcessingJob(processingJobId, { processedItems: 1 });
    } catch (err) {
      await db.resume.update({
        where: { id: resume.id },
        data: { status: "FAILED", errorMessage: resumeFailureMessage(err) },
      });
      await touchProcessingJob(processingJobId, { failedItems: 1 });
    }
  });

  const finalJob = await db.processingJob.findUnique({ where: { id: processingJobId } });
  await db.processingJob.update({
    where: { id: processingJobId },
    data: {
      status: (finalJob?.failedItems ?? 0) > 0 ? "COMPLETED_WITH_ERRORS" : "COMPLETED",
      finishedAt: new Date(),
      currentItemLabel: null,
    },
  });
}

export async function processTalentPoolRecategorizeJob(processingJobId: string): Promise<void> {
  const processingJob = await db.processingJob.findUnique({ where: { id: processingJobId } });
  if (!processingJob) return;

  await db.processingJob.update({
    where: { id: processingJobId },
    data: { status: "RUNNING", startedAt: new Date() },
  });

  const candidates = await db.candidate.findMany({ where: { screeningJobId: null } });

  await mapLimit(candidates, CONCURRENCY, async (candidate) => {
    await touchProcessingJob(processingJobId, { currentItemLabel: candidate.name ?? candidate.id });
    try {
      await categorizeAndScorePersist(candidate.id);
      await touchProcessingJob(processingJobId, { processedItems: 1 });
    } catch {
      await touchProcessingJob(processingJobId, { failedItems: 1 });
    }
  });

  await db.processingJob.update({
    where: { id: processingJobId },
    data: { status: "COMPLETED", finishedAt: new Date(), currentItemLabel: null },
  });
}
