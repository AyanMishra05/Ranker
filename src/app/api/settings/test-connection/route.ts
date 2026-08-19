import { NextResponse } from "next/server";
import { chatJSON } from "@/lib/ai/client";
import { isAiConfigured } from "@/lib/ai/client";
import { serverError } from "@/lib/api-utils";

export async function POST() {
  try {
    if (!(await isAiConfigured())) {
      return NextResponse.json({ ok: false, message: "No AI provider configured. Running in deterministic fallback mode." });
    }

    const result = await chatJSON<{ status?: string }>({
      system: `Respond with ONLY JSON: {"status": "ok"}`,
      user: "ping",
      maxTokens: 20,
    });

    if (result?.status === "ok") {
      return NextResponse.json({ ok: true, message: "Connected successfully." });
    }
    return NextResponse.json({ ok: false, message: "Could not reach the AI provider or got an unexpected response." });
  } catch (err) {
    return serverError(err);
  }
}
