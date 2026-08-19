"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest } from "@/lib/fetcher";
import { JOB_TITLE_PRESETS } from "@/lib/constants";

const EMPLOYMENT_TYPES = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERNSHIP", label: "Internship" },
];

export default function NewJobPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [location, setLocation] = useState("");
  const [employmentType, setEmploymentType] = useState<string>("");
  const [minEducation, setMinEducation] = useState("");
  const [experienceRequired, setExperienceRequired] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || jobDescription.trim().length < 20) {
      toast.error("Please provide a job title and a job description (at least 20 characters).");
      return;
    }
    setSubmitting(true);
    try {
      const { job } = await apiRequest<{ job: { id: string } }>("/api/jobs", "POST", {
        title,
        jobDescription,
        location: location || null,
        employmentType: employmentType || null,
        minEducation: minEducation || null,
        experienceRequired: experienceRequired || null,
      });
      toast.success("Requirements extracted. Review them before uploading resumes.");
      router.push(`/jobs/${job.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create screening job");
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="New Screening Job"
        description="Describe the role. We'll extract must-have and nice-to-have requirements automatically — you can edit them before screening."
      />

      <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-6 p-6 md:p-8">
        <div className="space-y-2">
          <Label htmlFor="title">Job Title</Label>
          <Input
            id="title"
            list="job-title-presets"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Data Engineer"
            required
          />
          <datalist id="job-title-presets">
            {JOB_TITLE_PRESETS.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>

        <div className="space-y-2">
          <Label htmlFor="jd">Job Description</Label>
          <Textarea
            id="jd"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here..."
            className="min-h-48"
            required
          />
          <p className="text-xs text-muted-foreground">
            We'll automatically identify must-have skills, nice-to-have skills, and experience requirements from this text.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="location">Location (optional)</Label>
            <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Remote, Bengaluru" />
          </div>
          <div className="space-y-2">
            <Label>Employment Type (optional)</Label>
            <Select value={employmentType} onValueChange={(v) => setEmploymentType(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {EMPLOYMENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="education">Minimum Education (optional)</Label>
            <Input
              id="education"
              value={minEducation}
              onChange={(e) => setMinEducation(e.target.value)}
              placeholder="e.g. Bachelor's Degree"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="experience">Required Experience (optional)</Label>
            <Input
              id="experience"
              value={experienceRequired}
              onChange={(e) => setExperienceRequired(e.target.value)}
              placeholder="e.g. 2+ years"
            />
            <p className="text-xs text-muted-foreground">Leave blank to auto-detect from the description.</p>
          </div>
        </div>

        <Button type="submit" disabled={submitting} size="lg" className="gap-2 w-full sm:w-auto">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Extract Requirements
        </Button>
      </form>
    </div>
  );
}
