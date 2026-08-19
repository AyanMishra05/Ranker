import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { handleResumeUpload, listResumes } from "@/lib/resume-upload";
import { notFound, serverError } from "@/lib/api-utils";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const resumes = await listResumes(jobId);
    return NextResponse.json({ resumes });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const job = await db.screeningJob.findUnique({ where: { id: jobId } });
    if (!job) return notFound("Screening job not found");

    const summary = await handleResumeUpload(req, jobId, jobId);
    return NextResponse.json(summary);
  } catch (err) {
    return serverError(err);
  }
}
