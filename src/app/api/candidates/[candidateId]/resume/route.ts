import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { readResumeFile } from "@/lib/storage";
import { notFound, serverError } from "@/lib/api-utils";

export async function GET(req: NextRequest, { params }: { params: Promise<{ candidateId: string }> }) {
  try {
    const { candidateId } = await params;
    const mode = req.nextUrl.searchParams.get("mode") === "download" ? "download" : "view";

    const candidate = await db.candidate.findUnique({
      where: { id: candidateId },
      include: { resume: true },
    });
    if (!candidate?.resume?.storedPath) return notFound("Resume file not available");

    const buffer = await readResumeFile(candidate.resume.storedPath);

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": candidate.resume.fileType || "application/octet-stream",
        "Content-Disposition": `${mode === "download" ? "attachment" : "inline"}; filename="${encodeURIComponent(
          candidate.resume.originalFilename,
        )}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
