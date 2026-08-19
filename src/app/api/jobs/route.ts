import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { extractJobRequirements } from "@/lib/ai/extract-jd";
import { getScoringWeights } from "@/lib/settings";
import { normalizeSkill } from "@/lib/skills-taxonomy";
import { badRequest, serverError } from "@/lib/api-utils";

export async function GET() {
  try {
    const jobs = await db.screeningJob.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { candidates: true, resumes: true } } },
    });

    const averages = await db.candidateScore.groupBy({
      by: ["screeningJobId"],
      _avg: { overallScore: true },
    });
    const avgByJob = new Map(averages.map((a) => [a.screeningJobId, a._avg.overallScore ?? 0]));

    return NextResponse.json({
      jobs: jobs.map((job) => ({
        id: job.id,
        title: job.title,
        location: job.location,
        status: job.status,
        isDemo: job.isDemo,
        createdAt: job.createdAt,
        candidateCount: job._count.candidates,
        resumeCount: job._count.resumes,
        averageScore: Math.round(avgByJob.get(job.id) ?? 0),
      })),
    });
  } catch (err) {
    return serverError(err);
  }
}

const CreateJobSchema = z.object({
  title: z.string().min(1),
  jobDescription: z.string().min(20),
  location: z.string().nullable().optional(),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"]).nullable().optional(),
  minEducation: z.string().nullable().optional(),
  experienceRequired: z.string().nullable().optional(),
  mustHaveSkills: z.array(z.string()).optional(),
  niceToHaveSkills: z.array(z.string()).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateJobSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues.map((i) => i.message).join(", "));
    }
    const data = parsed.data;

    const weights = await getScoringWeights();
    const jdResult = await extractJobRequirements(data.title, data.jobDescription);

    const requirementMap = new Map<string, { type: "MUST_HAVE" | "NICE_TO_HAVE"; category: string; label: string }>();
    for (const r of jdResult.requirements) {
      const key = `${r.category}:${r.label.toLowerCase()}`;
      requirementMap.set(key, r);
    }
    for (const skill of data.mustHaveSkills ?? []) {
      const canonical = normalizeSkill(skill).canonical;
      requirementMap.set(`SKILL:${canonical.toLowerCase()}`, { type: "MUST_HAVE", category: "SKILL", label: canonical });
    }
    for (const skill of data.niceToHaveSkills ?? []) {
      const canonical = normalizeSkill(skill).canonical;
      const key = `SKILL:${canonical.toLowerCase()}`;
      if (!requirementMap.has(key)) {
        requirementMap.set(key, { type: "NICE_TO_HAVE", category: "SKILL", label: canonical });
      }
    }

    const job = await db.screeningJob.create({
      data: {
        title: data.title,
        jobDescription: data.jobDescription,
        location: data.location || null,
        employmentType: data.employmentType || null,
        minEducation: data.minEducation || null,
        experienceRequired: data.experienceRequired || jdResult.experienceRequired,
        status: "DRAFT",
        scoringWeights: weights,
        requirements: {
          create: Array.from(requirementMap.values()).map((r) => ({
            type: r.type,
            category: r.category as "SKILL" | "EXPERIENCE" | "EDUCATION" | "ROLE" | "CERTIFICATION",
            label: r.label,
            normalizedKey: r.label.toLowerCase(),
          })),
        },
      },
      include: { requirements: true },
    });

    return NextResponse.json({ job }, { status: 201 });
  } catch (err) {
    return serverError(err);
  }
}
