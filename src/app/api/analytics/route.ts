import { NextRequest, NextResponse } from "next/server";
import { getAnalytics } from "@/lib/analytics";
import { serverError } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const jobId = req.nextUrl.searchParams.get("jobId");
    const analytics = await getAnalytics(jobId && jobId !== "all" ? jobId : null);
    return NextResponse.json(analytics);
  } catch (err) {
    return serverError(err);
  }
}
