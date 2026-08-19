import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { badRequest, serverError } from "@/lib/api-utils";
import { processRescoreJob } from "@/lib/queue/worker";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const candidateCount = await db.candidate.count({ where: { screeningJobId: jobId } });
    if (candidateCount === 0) {
      return badRequest("No candidates to rescore for this job yet.");
    }

    const processingJob = await db.processingJob.create({
      data: {
        screeningJobId: jobId,
        type: "SCORE_CANDIDATES",
        status: "PENDING",
        totalItems: candidateCount,
      },
    });

    after(() => processRescoreJob(processingJob.id));

    return NextResponse.json({ processingJobId: processingJob.id, totalItems: candidateCount });
  } catch (err) {
    return serverError(err);
  }
}
