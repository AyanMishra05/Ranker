import { NextResponse } from "next/server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { badRequest, serverError } from "@/lib/api-utils";
import { processTalentPoolAnalysisJob } from "@/lib/queue/worker";

export async function POST() {
  try {
    const retryable = await db.resume.findMany({
      where: { screeningJobId: null, status: "FAILED", NOT: { storedPath: "" } },
      select: { id: true },
    });

    if (retryable.length === 0) {
      return badRequest("No retryable failed resumes in the talent pool.");
    }

    await db.resume.updateMany({
      where: { id: { in: retryable.map((r) => r.id) } },
      data: { status: "PENDING", errorMessage: null },
    });

    const processingJob = await db.processingJob.create({
      data: {
        screeningJobId: null,
        type: "PARSE_RESUMES",
        status: "PENDING",
        totalItems: retryable.length,
      },
    });

    after(() => processTalentPoolAnalysisJob(processingJob.id));

    return NextResponse.json({ processingJobId: processingJob.id, totalItems: retryable.length });
  } catch (err) {
    return serverError(err);
  }
}
