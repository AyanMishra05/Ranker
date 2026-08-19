import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { badRequest, serverError } from "@/lib/api-utils";

const DecisionSchema = z.object({
  decision: z.enum(["NONE", "SHORTLIST", "REJECT", "MAYBE"]),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ candidateId: string }> }) {
  try {
    const { candidateId } = await params;
    const body = await req.json();
    const parsed = DecisionSchema.safeParse(body);
    if (!parsed.success) return badRequest("Invalid decision value");

    const decision = await db.recruiterDecision.upsert({
      where: { candidateId },
      create: { candidateId, decision: parsed.data.decision },
      update: { decision: parsed.data.decision },
    });

    return NextResponse.json({ decision });
  } catch (err) {
    return serverError(err);
  }
}
