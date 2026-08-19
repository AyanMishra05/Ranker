"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Sparkles, Save, X, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/fetcher";

export interface RequirementItem {
  type: "MUST_HAVE" | "NICE_TO_HAVE";
  category: "SKILL" | "EXPERIENCE" | "EDUCATION" | "ROLE" | "CERTIFICATION";
  label: string;
}

export function RequirementsEditor({
  jobId,
  initialRequirements,
  hasCandidates,
}: {
  jobId: string;
  initialRequirements: RequirementItem[];
  hasCandidates: boolean;
}) {
  const [requirements, setRequirements] = useState<RequirementItem[]>(initialRequirements);
  const [mustHaveInput, setMustHaveInput] = useState("");
  const [niceToHaveInput, setNiceToHaveInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [reextracting, setReextracting] = useState(false);
  const [dirty, setDirty] = useState(false);

  const other = requirements.filter((r) => r.category !== "SKILL");
  const mustHaveSkills = requirements.filter((r) => r.category === "SKILL" && r.type === "MUST_HAVE");
  const niceToHaveSkills = requirements.filter((r) => r.category === "SKILL" && r.type === "NICE_TO_HAVE");

  function addSkill(type: "MUST_HAVE" | "NICE_TO_HAVE", label: string) {
    if (!label.trim()) return;
    setRequirements((prev) => [...prev, { type, category: "SKILL", label: label.trim() }]);
    setDirty(true);
    if (type === "MUST_HAVE") setMustHaveInput("");
    else setNiceToHaveInput("");
  }

  function removeRequirement(target: RequirementItem) {
    setRequirements((prev) => prev.filter((r) => r !== target));
    setDirty(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await apiRequest(`/api/jobs/${jobId}/requirements`, "PUT", { requirements });
      setDirty(false);
      toast.success("Requirements saved.");
      if (hasCandidates) {
        await apiRequest(`/api/jobs/${jobId}/rescore`, "POST").catch(() => {});
        toast.success("Rescoring candidates with the updated requirements.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save requirements");
    } finally {
      setSaving(false);
    }
  }

  async function handleReextract() {
    setReextracting(true);
    try {
      const { requirements: fresh } = await apiRequest<{ requirements: RequirementItem[] }>(
        `/api/jobs/${jobId}/requirements`,
        "POST",
      );
      setRequirements(fresh);
      setDirty(false);
      toast.success("Requirements re-extracted from the job description.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to re-extract requirements");
    } finally {
      setReextracting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Extracted Requirements</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleReextract} disabled={reextracting} className="gap-1.5">
            <RefreshCw className={reextracting ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
            Re-extract from JD
          </Button>
          <Button size="sm" onClick={handleSave} disabled={saving || !dirty} className="gap-1.5">
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <RequirementColumn
          title="Must-have"
          items={mustHaveSkills}
          onRemove={removeRequirement}
          inputValue={mustHaveInput}
          onInputChange={setMustHaveInput}
          onAdd={() => addSkill("MUST_HAVE", mustHaveInput)}
          badgeClassName="bg-primary/10 text-primary border-primary/20"
        />
        <RequirementColumn
          title="Nice-to-have"
          items={niceToHaveSkills}
          onRemove={removeRequirement}
          inputValue={niceToHaveInput}
          onInputChange={setNiceToHaveInput}
          onAdd={() => addSkill("NICE_TO_HAVE", niceToHaveInput)}
          badgeClassName="bg-muted text-foreground"
        />
      </div>

      {other.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Other Requirements</p>
          <div className="flex flex-wrap gap-2">
            {other.map((r, i) => (
              <Badge key={`${r.category}-${i}`} variant="outline" className="gap-1.5">
                <span className="text-[10px] uppercase text-muted-foreground">{r.category}</span>
                {r.label}
                <button onClick={() => removeRequirement(r)} className="ml-0.5 hover:text-destructive">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </div>
      )}
      {dirty && (
        <p className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
          <Sparkles className="h-3 w-3" />
          You have unsaved changes.
        </p>
      )}
    </div>
  );
}

function RequirementColumn({
  title,
  items,
  onRemove,
  inputValue,
  onInputChange,
  onAdd,
  badgeClassName,
}: {
  title: string;
  items: RequirementItem[];
  onRemove: (item: RequirementItem) => void;
  inputValue: string;
  onInputChange: (v: string) => void;
  onAdd: () => void;
  badgeClassName: string;
}) {
  return (
    <div className="space-y-2 rounded-xl border p-4">
      <p className="text-sm font-medium">{title}</p>
      <div className="flex flex-wrap gap-2 min-h-8">
        {items.length === 0 && <p className="text-sm text-muted-foreground">None yet</p>}
        {items.map((item, i) => (
          <Badge key={`${item.label}-${i}`} variant="outline" className={badgeClassName + " gap-1.5"}>
            {item.label}
            <button onClick={() => onRemove(item)} className="ml-0.5 hover:text-destructive">
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
      </div>
      <div className="flex gap-2 pt-1">
        <Input
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder="Add a skill..."
          className="h-8"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onAdd();
            }
          }}
        />
        <Button size="icon-sm" variant="outline" onClick={onAdd}>
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
