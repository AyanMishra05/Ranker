"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Loader2, Save, PlugZap, CheckCircle2, XCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { fetcher, apiRequest } from "@/lib/fetcher";
import { DEFAULT_SCORING_WEIGHTS, SCORING_WEIGHT_LABELS, type ScoringWeights } from "@/lib/constants";

interface SettingsData {
  scoringWeights: ScoringWeights;
  aiBaseUrl: string | null;
  aiModel: string | null;
  aiKeyConfigured: boolean;
  processingBatchSize: number;
}

export default function SettingsPage() {
  const { data, mutate } = useSWR<SettingsData>("/api/settings", fetcher);

  const [weights, setWeights] = useState<ScoringWeights>(DEFAULT_SCORING_WEIGHTS);
  const [aiBaseUrl, setAiBaseUrl] = useState("");
  const [aiModel, setAiModel] = useState("");
  const [aiApiKey, setAiApiKey] = useState("");
  const [savingWeights, setSavingWeights] = useState(false);
  const [savingAi, setSavingAi] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (data) {
      setWeights(data.scoringWeights);
      setAiBaseUrl(data.aiBaseUrl ?? "");
      setAiModel(data.aiModel ?? "");
    }
  }, [data]);

  const weightSum = Object.values(weights).reduce((a, b) => a + b, 0);

  async function handleSaveWeights() {
    if (Math.abs(weightSum - 100) > 0.5) {
      toast.error(`Weights must sum to 100 (currently ${weightSum}).`);
      return;
    }
    setSavingWeights(true);
    try {
      await apiRequest("/api/settings", "PUT", { scoringWeights: weights });
      toast.success("Scoring weights saved. New screenings will use these weights.");
      mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save weights");
    } finally {
      setSavingWeights(false);
    }
  }

  async function handleSaveAi() {
    setSavingAi(true);
    try {
      await apiRequest("/api/settings", "PUT", {
        aiBaseUrl: aiBaseUrl || null,
        aiModel: aiModel || null,
        ...(aiApiKey ? { aiApiKey } : {}),
      });
      toast.success("AI provider settings saved.");
      setAiApiKey("");
      mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save AI settings");
    } finally {
      setSavingAi(false);
    }
  }

  async function handleTestConnection() {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await apiRequest<{ ok: boolean; message: string }>("/api/settings/test-connection", "POST");
      setTestResult(result);
    } catch (err) {
      setTestResult({ ok: false, message: err instanceof Error ? err.message : "Test failed" });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Settings" description="Configure scoring weights and your AI provider." />

      <div className="mx-auto max-w-2xl space-y-8 p-6 md:p-8">
        <section className="space-y-4 rounded-xl border p-5">
          <div>
            <h2 className="font-medium">Scoring Weights</h2>
            <p className="text-sm text-muted-foreground">
              How much each dimension contributes to the overall match score. Must sum to 100.
            </p>
          </div>

          <div className="space-y-5">
            {Object.entries(SCORING_WEIGHT_LABELS).map(([key, label]) => (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <Label>{label}</Label>
                  <span className="font-medium tabular-nums">{weights[key as keyof ScoringWeights]}%</span>
                </div>
                <Slider
                  value={[weights[key as keyof ScoringWeights]]}
                  onValueChange={(v) => {
                    const next = Array.isArray(v) ? v[0] : v;
                    setWeights((prev) => ({ ...prev, [key]: next }));
                  }}
                  max={100}
                  step={1}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className={weightSum === 100 ? "text-sm text-muted-foreground" : "text-sm text-destructive"}>
              Total: {weightSum}%
            </span>
            <Button onClick={handleSaveWeights} disabled={savingWeights} className="gap-1.5">
              {savingWeights ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Weights
            </Button>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border p-5">
          <div>
            <h2 className="font-medium">AI Provider</h2>
            <p className="text-sm text-muted-foreground">
              Any OpenAI-compatible endpoint works — OpenRouter, NVIDIA NIM, or a self-hosted model. Leave the API key
              blank to run in deterministic fallback mode (no external calls).
            </p>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="base-url">API Base URL</Label>
              <Input id="base-url" value={aiBaseUrl} onChange={(e) => setAiBaseUrl(e.target.value)} placeholder="https://openrouter.ai/api/v1" />
              <div className="text-xs text-muted-foreground space-y-0.5">
                <p>
                  The API endpoint base — <strong>not</strong> the provider&apos;s homepage or a model&apos;s
                  webpage. This gets <code className="rounded bg-muted px-1 py-0.5">/chat/completions</code> appended
                  automatically.
                </p>
                <p>
                  OpenRouter: <code className="rounded bg-muted px-1 py-0.5">https://openrouter.ai/api/v1</code>{" "}
                  (not <code className="line-through">https://openrouter.ai</code> or a{" "}
                  <code className="line-through">/models/...</code> page)
                </p>
                <p>
                  NVIDIA NIM: <code className="rounded bg-muted px-1 py-0.5">https://integrate.api.nvidia.com/v1</code>
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="model">Model</Label>
              <Input id="model" value={aiModel} onChange={(e) => setAiModel(e.target.value)} placeholder="openai/gpt-4o-mini" />
              <p className="text-xs text-muted-foreground">
                The exact model ID your provider expects, e.g.{" "}
                <code className="rounded bg-muted px-1 py-0.5">openai/gpt-4o-mini</code> on OpenRouter or{" "}
                <code className="rounded bg-muted px-1 py-0.5">meta/llama-3.1-8b-instruct</code> on NVIDIA NIM — copy
                it from the model&apos;s API/code snippet, not its display name.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="api-key">API Key</Label>
              <Input
                id="api-key"
                type="password"
                value={aiApiKey}
                onChange={(e) => setAiApiKey(e.target.value)}
                placeholder={data?.aiKeyConfigured ? "•••••••••••• (configured)" : "sk-..."}
              />
              <p className="text-xs text-muted-foreground">Stored server-side only. Never sent to the browser.</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Button variant="outline" onClick={handleTestConnection} disabled={testing} className="gap-1.5">
              {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4" />}
              Test Connection
            </Button>
            <Button onClick={handleSaveAi} disabled={savingAi} className="gap-1.5">
              {savingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save
            </Button>
          </div>

          {testResult && (
            <div
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                testResult.ok ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
              }`}
            >
              {testResult.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              {testResult.message}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
