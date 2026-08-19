import { NextResponse } from "next/server";
import { after } from "next/server";
import { db } from "@/lib/db";
import { badRequest, serverError } from "@/lib/api-utils";
import { processTalentPoolRecategorizeJob } from "@/lib/queue/worker";

export async function POST() {
  try {
    const candidateCount = await db.candidate.count({ where: { screeningJobId: null } });
    if (candidateCount === 0) {
      return badRequest("No talent-pool candidates to re-categorize yet.");
    }

    const processingJob = await db.processingJob.create({
      data: {
        screeningJobId: null,
        type: "CATEGORIZE_CANDIDATES",
        status: "PENDING",
        totalItems: candidateCount,
      },
    });

    after(() => processTalentPoolRecategorizeJob(processingJob.id));

    return NextResponse.json({ processingJobId: processingJob.id, totalItems: candidateCount });
  } catch (err) {
    return serverError(err);
  }
}
