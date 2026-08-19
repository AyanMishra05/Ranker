import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { badRequest, serverError } from "@/lib/api-utils";
import { processResumeParsingJob } from "@/lib/queue/worker";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const retryable = await db.resume.findMany({
      where: { screeningJobId: jobId, status: "FAILED", NOT: { storedPath: "" } },
      select: { id: true },
    });

    if (retryable.length === 0) {
      return badRequest("No retryable failed resumes for this job.");
    }

    await db.resume.updateMany({
      where: { id: { in: retryable.map((r) => r.id) } },
      data: { status: "PENDING", errorMessage: null },
    });

    const processingJob = await db.processingJob.create({
      data: {
        screeningJobId: jobId,
        type: "PARSE_RESUMES",
        status: "PENDING",
        totalItems: retryable.length,
      },
    });

    await db.screeningJob.update({ where: { id: jobId }, data: { status: "PROCESSING" } });

    after(() => processResumeParsingJob(processingJob.id));

    return NextResponse.json({ processingJobId: processingJob.id, totalItems: retryable.length });
  } catch (err) {
    return serverError(err);
  }
}
