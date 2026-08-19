// Thin adapter around any OpenAI-compatible chat/completions endpoint
// (OpenRouter, NVIDIA NIM, self-hosted vLLM, etc). Every caller in the
// pipeline must tolerate a `null` response and fall back to a deterministic
// heuristic — this is what keeps Demo Mode and "no key configured" working.

import { getAiConfig, type AiConfig } from "@/lib/settings";

interface ChatJSONParams {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
}

export async function isAiConfigured(): Promise<boolean> {
  return (await getAiConfig()) !== null;
}

function extractJson(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return trimmed;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return null;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("AI request timed out")), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer!);
  }
}

/**
 * Calls the configured LLM and parses a JSON object from its response.
 * Returns null (never throws) on missing config, network failure, rate
 * limiting, or unparseable output — callers must have a deterministic
 * fallback path.
 */
export async function chatJSON<T = unknown>(params: ChatJSONParams): Promise<T | null> {
  const config: AiConfig | null = await getAiConfig();
  if (!config) return null;

  const maxRetries = 2;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await withTimeout(
        fetch(`${config.baseUrl.replace(/\/$/, "")}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify({
            model: config.model,
            temperature: params.temperature ?? 0.2,
            max_tokens: params.maxTokens ?? 1500,
            messages: [
              { role: "system", content: params.system },
              { role: "user", content: params.user },
            ],
          }),
        }),
        20_000,
      );

      if (response.status === 429 || response.status >= 500) {
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
          continue;
        }
        return null;
      }

      if (!response.ok) return null;

      const data = await response.json();
      const content: string | undefined = data?.choices?.[0]?.message?.content;
      if (!content) return null;

      const jsonText = extractJson(content);
      if (!jsonText) return null;

      return JSON.parse(jsonText) as T;
    } catch {
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
        continue;
      }
      return null;
    }
  }
  return null;
}
