import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAppSettings, updateAppSettings } from "@/lib/settings";
import { badRequest, serverError } from "@/lib/api-utils";

export async function GET() {
  try {
    const settings = await getAppSettings();
    return NextResponse.json({
      scoringWeights: settings.scoringWeights,
      aiBaseUrl: settings.aiBaseUrl,
      aiModel: settings.aiModel,
      aiKeyConfigured: !!settings.aiApiKey,
      processingBatchSize: settings.processingBatchSize,
    });
  } catch (err) {
    return serverError(err);
  }
}

const WeightsSchema = z.object({
  skills: z.number().min(0).max(100),
  experience: z.number().min(0).max(100),
  role: z.number().min(0).max(100),
  projects: z.number().min(0).max(100),
  education: z.number().min(0).max(100),
  seniority: z.number().min(0).max(100),
  niceToHave: z.number().min(0).max(100),
});

const UpdateSchema = z.object({
  scoringWeights: WeightsSchema.optional(),
  aiBaseUrl: z.string().nullable().optional(),
  aiApiKey: z.string().nullable().optional(),
  aiModel: z.string().nullable().optional(),
  processingBatchSize: z.number().min(1).max(10).optional(),
});

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = UpdateSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(parsed.error.issues.map((i) => i.message).join(", "));
    }

    if (parsed.data.scoringWeights) {
      const sum = Object.values(parsed.data.scoringWeights).reduce((a, b) => a + b, 0);
      if (Math.abs(sum - 100) > 0.5) {
        return badRequest(`Scoring weights must sum to 100 (currently ${sum}).`);
      }
    }

    const updateData = { ...parsed.data };
    if (updateData.aiApiKey === "") delete updateData.aiApiKey;

    const settings = await updateAppSettings(updateData);
    return NextResponse.json({
      scoringWeights: settings.scoringWeights,
      aiBaseUrl: settings.aiBaseUrl,
      aiModel: settings.aiModel,
      aiKeyConfigured: !!settings.aiApiKey,
      processingBatchSize: settings.processingBatchSize,
    });
  } catch (err) {
    return serverError(err);
  }
}
