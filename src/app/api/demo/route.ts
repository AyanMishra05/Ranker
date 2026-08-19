import { NextResponse } from "next/server";
import { ensureDemoJob, findDemoJobId } from "@/lib/demo/seed-demo";
import { serverError } from "@/lib/api-utils";

export async function GET() {
  try {
    const jobId = await findDemoJobId();
    return NextResponse.json({ jobId });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST() {
  try {
    const jobId = await ensureDemoJob();
    return NextResponse.json({ jobId });
  } catch (err) {
    return serverError(err);
  }
}
