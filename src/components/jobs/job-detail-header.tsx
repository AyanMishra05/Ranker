import { MapPin, Briefcase, GraduationCap, Clock, PlayCircle } from "lucide-react";
import { JobStatusBadge } from "@/components/jobs/job-status-badge";
import { JobActionsMenu } from "@/components/jobs/job-actions-menu";

interface JobForHeader {
  id: string;
  title: string;
  location: string | null;
  employmentType: string | null;
  minEducation: string | null;
  experienceRequired: string | null;
  status: string;
  isDemo: boolean;
  _count: { candidates: number; resumes: number };
}

export function JobDetailHeader({ job }: { job: JobForHeader }) {
  const chips = [
    job.location && { icon: MapPin, label: job.location },
    job.employmentType && { icon: Briefcase, label: job.employmentType.replace("_", "-").toLowerCase() },
    job.minEducation && { icon: GraduationCap, label: job.minEducation },
    job.experienceRequired && { icon: Clock, label: job.experienceRequired },
  ].filter(Boolean) as { icon: typeof MapPin; label: string }[];

  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b px-6 py-5 md:px-8">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight">{job.title}</h1>
          <JobStatusBadge status={job.status} />
          {job.isDemo && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              <PlayCircle className="h-3 w-3" />
              Demo
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          {chips.map((chip, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <chip.icon className="h-3.5 w-3.5" />
              {chip.label}
            </span>
          ))}
          <span>
            {job._count.resumes} resumes · {job._count.candidates} candidates
          </span>
        </div>
      </div>
      <JobActionsMenu jobId={job.id} jobTitle={job.title} />
    </div>
  );
}
