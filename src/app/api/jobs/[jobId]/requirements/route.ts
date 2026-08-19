import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { normalizeSkill } from "@/lib/skills-taxonomy";
import { badRequest, serverError } from "@/lib/api-utils";
import { regenerateJobRequirements } from "@/lib/queue/worker";

const RequirementSchema = z.object({
  type: z.enum(["MUST_HAVE", "NICE_TO_HAVE"]),
  category: z.enum(["SKILL", "EXPERIENCE", "EDUCATION", "ROLE", "CERTIFICATION"]),
  label: z.string().min(1),
});

const ReplaceSchema = z.object({ requirements: z.array(RequirementSchema) });

export async function PUT(req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const body = await req.json();
    const parsed = ReplaceSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues.map((i) => i.message).join(", "));
    }

    const requirements = parsed.data.requirements.map((r) => ({
      type: r.type,
      category: r.category,
      label: r.category === "SKILL" ? normalizeSkill(r.label).canonical : r.label,
    }));

    await db.$transaction([
      db.jobRequirement.deleteMany({ where: { screeningJobId: jobId } }),
      db.jobRequirement.createMany({
        data: requirements.map((r) => ({
          screeningJobId: jobId,
          type: r.type,
          category: r.category,
          label: r.label,
          normalizedKey: r.label.toLowerCase(),
        })),
      }),
    ]);

    const updated = await db.jobRequirement.findMany({ where: { screeningJobId: jobId }, orderBy: { createdAt: "asc" } });
    return NextResponse.json({ requirements: updated });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    await regenerateJobRequirements(jobId);
    const updated = await db.jobRequirement.findMany({ where: { screeningJobId: jobId }, orderBy: { createdAt: "asc" } });
    return NextResponse.json({ requirements: updated });
  } catch (err) {
    return serverError(err);
  }
}
