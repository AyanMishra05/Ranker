import { db } from "@/lib/db";
import { DEFAULT_SCORING_WEIGHTS, type ScoringWeights } from "@/lib/constants";

const SETTINGS_ID = "singleton";

export interface AppSettingsData {
  scoringWeights: ScoringWeights;
  aiBaseUrl: string | null;
  aiApiKey: string | null;
  aiModel: string | null;
  processingBatchSize: number;
}

let cache: AppSettingsData | null = null;

export function invalidateSettingsCache() {
  cache = null;
}

export async function getAppSettings(): Promise<AppSettingsData> {
  if (cache) return cache;

  const row = await db.appSettings.upsert({
    where: { id: SETTINGS_ID },
    update: {},
    create: {
      id: SETTINGS_ID,
      scoringWeights: DEFAULT_SCORING_WEIGHTS,
      aiBaseUrl: process.env.AI_BASE_URL ?? null,
      aiApiKey: process.env.AI_API_KEY || null,
      aiModel: process.env.AI_MODEL ?? null,
    },
  });

  cache = {
    scoringWeights: (row.scoringWeights as unknown as ScoringWeights) ?? DEFAULT_SCORING_WEIGHTS,
    aiBaseUrl: row.aiBaseUrl,
    aiApiKey: row.aiApiKey,
    aiModel: row.aiModel,
    processingBatchSize: row.processingBatchSize,
  };
  return cache;
}

export async function updateAppSettings(
  data: Partial<{
    scoringWeights: ScoringWeights;
    aiBaseUrl: string | null;
    aiApiKey: string | null;
    aiModel: string | null;
    processingBatchSize: number;
  }>,
): Promise<AppSettingsData> {
  await db.appSettings.upsert({
    where: { id: SETTINGS_ID },
    update: data,
    create: {
      id: SETTINGS_ID,
      scoringWeights: data.scoringWeights ?? DEFAULT_SCORING_WEIGHTS,
      aiBaseUrl: data.aiBaseUrl ?? null,
      aiApiKey: data.aiApiKey ?? null,
      aiModel: data.aiModel ?? null,
      processingBatchSize: data.processingBatchSize ?? 5,
    },
  });
  invalidateSettingsCache();
  return getAppSettings();
}

export async function getScoringWeights(): Promise<ScoringWeights> {
  const settings = await getAppSettings();
  return settings.scoringWeights;
}

export interface AiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export async function getAiConfig(): Promise<AiConfig | null> {
  const settings = await getAppSettings();
  const baseUrl = settings.aiBaseUrl || process.env.AI_BASE_URL || "";
  const apiKey = settings.aiApiKey || process.env.AI_API_KEY || "";
  const model = settings.aiModel || process.env.AI_MODEL || "";
  if (!baseUrl.trim() || !apiKey.trim() || !model.trim()) return null;
  return { baseUrl: baseUrl.trim(), apiKey: apiKey.trim(), model: model.trim() };
}
