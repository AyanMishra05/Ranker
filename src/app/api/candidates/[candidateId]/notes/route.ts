import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { badRequest, serverError } from "@/lib/api-utils";

const NoteSchema = z.object({ body: z.string().min(1).max(2000) });

export async function POST(req: NextRequest, { params }: { params: Promise<{ candidateId: string }> }) {
  try {
    const { candidateId } = await params;
    const body = await req.json();
    const parsed = NoteSchema.safeParse(body);
    if (!parsed.success) return badRequest("Note body is required");

    const note = await db.note.create({ data: { candidateId, body: parsed.data.body } });
    return NextResponse.json({ note }, { status: 201 });
  } catch (err) {
    return serverError(err);
  }
}
