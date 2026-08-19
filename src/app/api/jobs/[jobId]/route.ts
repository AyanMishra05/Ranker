import { NextRequest, NextResponse } from "next/server";
import { rm } from "fs/promises";
import path from "path";
import { z } from "zod";
import { db } from "@/lib/db";
import { badRequest, notFound, serverError } from "@/lib/api-utils";
import { UPLOAD_DIR } from "@/lib/constants";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const job = await db.screeningJob.findUnique({
      where: { id: jobId },
      include: {
        requirements: { orderBy: { createdAt: "asc" } },
        _count: { select: { candidates: true, resumes: true } },
      },
    });
    if (!job) return notFound("Screening job not found");
    return NextResponse.json({ job });
  } catch (err) {
    return serverError(err);
  }
}

const UpdateJobSchema = z.object({
  title: z.string().min(1).optional(),
  jobDescription: z.string().min(20).optional(),
  location: z.string().nullable().optional(),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"]).nullable().optional(),
  minEducation: z.string().nullable().optional(),
  experienceRequired: z.string().nullable().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const body = await req.json();
    const parsed = UpdateJobSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues.map((i) => i.message).join(", "));
    }
    const job = await db.screeningJob.update({ where: { id: jobId }, data: parsed.data });
    return NextResponse.json({ job });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    await db.screeningJob.delete({ where: { id: jobId } });
    await rm(path.join(/* turbopackIgnore: true */ process.cwd(), UPLOAD_DIR, jobId), {
      recursive: true,
      force: true,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
