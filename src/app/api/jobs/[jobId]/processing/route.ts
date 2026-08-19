import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serverError } from "@/lib/api-utils";

export async function GET(req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const id = req.nextUrl.searchParams.get("id");

    const processingJob = id
      ? await db.processingJob.findUnique({ where: { id } })
      : await db.processingJob.findFirst({
          where: { screeningJobId: jobId },
          orderBy: { createdAt: "desc" },
        });

    if (!processingJob) {
      return NextResponse.json({ processingJob: null });
    }

    const percent =
      processingJob.totalItems === 0
        ? 0
        : Math.round(
            ((processingJob.processedItems + processingJob.failedItems) / processingJob.totalItems) * 100,
          );

    return NextResponse.json({ processingJob: { ...processingJob, percent } });
  } catch (err) {
    return serverError(err);
  }
}
