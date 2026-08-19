import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { badRequest, notFound, serverError } from "@/lib/api-utils";
import { processResumeParsingJob } from "@/lib/queue/worker";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const job = await db.screeningJob.findUnique({ where: { id: jobId } });
    if (!job) return notFound("Screening job not found");

    const pendingCount = await db.resume.count({ where: { screeningJobId: jobId, status: "PENDING" } });
    if (pendingCount === 0) {
      return badRequest("No resumes are ready to process for this job.");
    }

    const processingJob = await db.processingJob.create({
      data: {
        screeningJobId: jobId,
        type: "PARSE_RESUMES",
        status: "PENDING",
        totalItems: pendingCount,
      },
    });

    await db.screeningJob.update({ where: { id: jobId }, data: { status: "PROCESSING" } });

    after(() => processResumeParsingJob(processingJob.id));

    return NextResponse.json({ processingJobId: processingJob.id, totalItems: pendingCount });
  } catch (err) {
    return serverError(err);
  }
}
