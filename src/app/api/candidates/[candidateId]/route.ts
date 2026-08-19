import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notFound, serverError } from "@/lib/api-utils";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ candidateId: string }> }) {
  try {
    const { candidateId } = await params;
    const candidate = await db.candidate.findUnique({
      where: { id: candidateId },
      include: {
        score: true,
        decision: true,
        skills: true,
        experiences: true,
        notes: { orderBy: { createdAt: "desc" } },
        resume: {
          select: { id: true, originalFilename: true, fileType: true, status: true, errorMessage: true },
        },
        screeningJob: {
          select: {
            id: true,
            title: true,
            jobDescription: true,
            requirements: true,
            scoringWeights: true,
          },
        },
      },
    });
    if (!candidate) return notFound("Candidate not found");
    return NextResponse.json({ candidate });
  } catch (err) {
    return serverError(err);
  }
}
