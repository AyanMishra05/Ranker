import { NextResponse } from "next/server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { badRequest, serverError } from "@/lib/api-utils";
import { processTalentPoolAnalysisJob } from "@/lib/queue/worker";

export async function POST() {
  try {
    const pendingCount = await db.resume.count({ where: { screeningJobId: null, status: "PENDING" } });
    if (pendingCount === 0) {
      return badRequest("No resumes are ready to analyze in the talent pool.");
    }

    const processingJob = await db.processingJob.create({
      data: {
        screeningJobId: null,
        type: "PARSE_RESUMES",
        status: "PENDING",
        totalItems: pendingCount,
      },
    });

    after(() => processTalentPoolAnalysisJob(processingJob.id));

    return NextResponse.json({ processingJobId: processingJob.id, totalItems: pendingCount });
  } catch (err) {
    return serverError(err);
  }
}
