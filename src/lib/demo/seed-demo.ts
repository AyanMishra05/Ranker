import { db } from "@/lib/db";
import { normalizeSkill } from "@/lib/skills-taxonomy";
import { extractJobRequirements } from "@/lib/ai/extract-jd";
import { scoreCandidate, type RequirementInput } from "@/lib/scoring/engine";
import { generateExplanation } from "@/lib/ai/explain";
import { getScoringWeights } from "@/lib/settings";
import { DEMO_CANDIDATES, DEMO_JOB_DESCRIPTION, DEMO_JOB_TITLE } from "@/lib/demo/demo-data";
import { saveResumeFile } from "@/lib/storage";
import { DEFAULT_SCORING_WEIGHTS } from "@/lib/constants";
import type { SkillCategory } from "@/generated/prisma/client";

function buildResumeText(candidate: (typeof DEMO_CANDIDATES)[number]): string {
  const lines = [
    candidate.name,
    `${candidate.email} | ${candidate.phone} | ${candidate.location}`,
    candidate.linkedinUrl ?? "",
    candidate.githubUrl ?? "",
    "",
    `${candidate.currentRole} — ${candidate.totalYearsExperience} years of experience`,
    "",
    "EDUCATION",
    ...candidate.education,
    "",
    "CERTIFICATIONS",
    ...candidate.certifications,
    "",
    "SKILLS",
    candidate.skills.join(", "),
    "",
    "EXPERIENCE",
    ...candidate.experiences.flatMap((exp) => [
      `${exp.title}, ${exp.company} (${exp.startDate} - ${exp.endDate})`,
      exp.description,
      "",
    ]),
  ];
  return lines.filter((l) => l !== undefined).join("\n");
}

export async function findDemoJobId(): Promise<string | null> {
  const existing = await db.screeningJob.findFirst({
    where: { isDemo: true },
    orderBy: { createdAt: "asc" },
  });
  return existing?.id ?? null;
}

export async function ensureDemoJob(): Promise<string> {
  const existingId = await findDemoJobId();
  if (existingId) return existingId;

  const weights = await getScoringWeights().catch(() => DEFAULT_SCORING_WEIGHTS);
  const jdResult = await extractJobRequirements(DEMO_JOB_TITLE, DEMO_JOB_DESCRIPTION);

  const job = await db.screeningJob.create({
    data: {
      title: DEMO_JOB_TITLE,
      jobDescription: DEMO_JOB_DESCRIPTION,
      location: "Remote",
      employmentType: "FULL_TIME",
      minEducation: "Bachelor's Degree",
      experienceRequired: jdResult.experienceRequired ?? "2+ years",
      status: "PROCESSING",
      scoringWeights: weights,
      isDemo: true,
      requirements: {
        create: jdResult.requirements.map((r) => ({
          type: r.type,
          category: r.category,
          label: r.label,
          normalizedKey: r.label.toLowerCase(),
        })),
      },
    },
    include: { requirements: true },
  });

  const requirements: RequirementInput[] = job.requirements.map((r) => ({
    type: r.type,
    category: r.category,
    label: r.label,
  }));

  for (const demoCandidate of DEMO_CANDIDATES) {
    const resumeText = buildResumeText(demoCandidate);
    const buffer = Buffer.from(resumeText, "utf-8");

    const resume = await db.resume.create({
      data: {
        screeningJobId: job.id,
        originalFilename: `${demoCandidate.name.replace(/\s+/g, "_")}_Resume.txt`,
        storedPath: "",
        fileHash: `demo-${demoCandidate.email}`,
        fileType: "text/plain",
        sizeBytes: buffer.byteLength,
        status: "PARSED",
        rawText: resumeText,
      },
    });

    const storedPath = await saveResumeFile(job.id, resume.id, resume.originalFilename, buffer);
    await db.resume.update({ where: { id: resume.id }, data: { storedPath } });

    const skills = demoCandidate.skills.map((s) => {
      const normalized = normalizeSkill(s);
      return { skillName: normalized.canonical, category: normalized.category };
    });

    const candidate = await db.candidate.create({
      data: {
        resumeId: resume.id,
        screeningJobId: job.id,
        name: demoCandidate.name,
        email: demoCandidate.email,
        phone: demoCandidate.phone,
        location: demoCandidate.location,
        linkedinUrl: demoCandidate.linkedinUrl,
        githubUrl: demoCandidate.githubUrl,
        currentRole: demoCandidate.currentRole,
        totalYearsExperience: demoCandidate.totalYearsExperience,
        relevantYearsExperience: demoCandidate.totalYearsExperience,
        educationJson: demoCandidate.education,
        certificationsJson: demoCandidate.certifications,
        skills: {
          create: skills.map((s) => ({
            skillName: s.skillName,
            normalizedSkill: s.skillName,
            category: s.category as SkillCategory,
            evidenceSnippet: demoCandidate.experiences[0]?.description.slice(0, 140),
          })),
        },
        experiences: {
          create: demoCandidate.experiences.map((e) => ({
            title: e.title,
            company: e.company,
            startDate: e.startDate,
            endDate: e.endDate,
            description: e.description,
          })),
        },
      },
      include: { skills: true, experiences: true },
    });

    const result = scoreCandidate({
      jobTitle: job.title,
      requirements,
      experienceRequiredText: job.experienceRequired,
      minEducation: job.minEducation,
      weights,
      candidate: {
        currentRole: candidate.currentRole,
        totalYearsExperience: candidate.totalYearsExperience,
        relevantYearsExperience: candidate.relevantYearsExperience,
        education: demoCandidate.education,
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

    const explanation = await generateExplanation(candidate.name, job.title, result);

    await db.candidateScore.create({
      data: {
        candidateId: candidate.id,
        screeningJobId: job.id,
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
    });

    await db.recruiterDecision.create({ data: { candidateId: candidate.id } });
  }

  await db.screeningJob.update({ where: { id: job.id }, data: { status: "READY" } });

  return job.id;
}
