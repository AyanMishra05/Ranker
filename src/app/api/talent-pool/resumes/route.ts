import { NextRequest, NextResponse } from "next/server";
import { handleResumeUpload, listResumes } from "@/lib/resume-upload";
import { TALENT_POOL_BUCKET } from "@/lib/constants";
import { serverError } from "@/lib/api-utils";

export async function GET() {
  try {
    const resumes = await listResumes(null);
    return NextResponse.json({ resumes });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const summary = await handleResumeUpload(req, null, TALENT_POOL_BUCKET);
    return NextResponse.json(summary);
  } catch (err) {
    return serverError(err);
  }
}
