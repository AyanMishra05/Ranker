import { notFound } from "next/navigation";
import Link from "next/link";
import {
  Mail,
  Phone,
  MapPin,
  Briefcase,
  CheckCircle2,
  XCircle,
  Quote,
  ArrowLeft,
} from "lucide-react";
import { db } from "@/lib/db";
import { BigScoreRing, ScoreBar } from "@/components/shared/score-bar";
import { RecommendationBadge } from "@/components/shared/recommendation-badge";
import { CandidateHeaderActions } from "@/components/candidates/candidate-header-actions";
import { CandidateNotes } from "@/components/candidates/candidate-notes";
import { CandidateSidebarInfo } from "@/components/candidates/candidate-sidebar-info";
import { Badge } from "@/components/ui/badge";

interface MatchedReq {
  label: string;
  type: "MUST_HAVE" | "NICE_TO_HAVE";
  category: string;
  matched: boolean;
  evidence: string | null;
}

export default async function CandidateDetailPage({
  params,
}: {
  params: Promise<{ jobId: string; candidateId: string }>;
}) {
  const { jobId, candidateId } = await params;
  const candidate = await db.candidate.findUnique({
    where: { id: candidateId },
    include: {
      score: true,
      decision: true,
      skills: true,
      experiences: true,
      notes: { orderBy: { createdAt: "desc" } },
      resume: { select: { originalFilename: true, status: true } },
      screeningJob: { select: { id: true, title: true } },
    },
  });

  if (!candidate || !candidate.screeningJob || candidate.screeningJobId !== jobId) notFound();

  const score = candidate.score;
  const matched = (score?.matchedRequirements as unknown as MatchedReq[] | null) ?? [];
  const matchedList = matched.filter((m) => m.matched);
  const missingList = matched.filter((m) => !m.matched);
  const evidenceEntries = Object.entries((score?.evidence as Record<string, string> | null) ?? {});
  const education = (candidate.educationJson as string[] | null) ?? [];
  const certifications = (candidate.certificationsJson as string[] | null) ?? [];

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-6xl">
      <Link href={`/jobs/${jobId}/candidates`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Candidates
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-6 rounded-xl border bg-card p-6">
        <div className="space-y-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{candidate.name ?? "Unknown Candidate"}</h1>
            <p className="text-muted-foreground">{candidate.currentRole ?? "—"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            {candidate.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {candidate.location}
              </span>
            )}
            {candidate.email && (
              <span className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {candidate.email}
              </span>
            )}
            {candidate.phone && (
              <span className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                {candidate.phone}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {score && <RecommendationBadge recommendation={score.recommendation} />}
            <span className="text-sm text-muted-foreground">
              Applying to <Link href={`/jobs/${jobId}`} className="hover:underline">{candidate.screeningJob.title}</Link>
            </span>
          </div>
          <CandidateHeaderActions candidateId={candidate.id} initialDecision={candidate.decision?.decision ?? "NONE"} />
        </div>
        {score && <BigScoreRing score={score.overallScore} />}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {score && (
            <div className="space-y-4 rounded-xl border p-5">
              <h2 className="font-medium">Match Analysis</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <ScoreBar label="Skills" score={score.skillsScore} />
                <ScoreBar label="Experience" score={score.experienceScore} />
                <ScoreBar label="Role Alignment" score={score.roleScore} />
                <ScoreBar label="Projects" score={score.projectScore} />
                <ScoreBar label="Education" score={score.educationScore} />
                <ScoreBar label="Seniority" score={score.seniorityScore} />
              </div>
            </div>
          )}

          {score?.explanation && (
            <div className="rounded-xl border bg-primary/5 p-5 text-sm leading-relaxed">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-primary">AI Explanation</p>
              {score.explanation}
            </div>
          )}

          {score && (score.strengths as string[]).length + (score.missing as string[]).length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 rounded-xl border p-4">
                <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Strengths
                </p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {(score.strengths as string[]).map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2 rounded-xl border p-4">
                <p className="flex items-center gap-1.5 text-sm font-medium text-red-600 dark:text-red-400">
                  <XCircle className="h-4 w-4" />
                  Missing
                </p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {(score.missing as string[]).length === 0 && <li>None — strong coverage.</li>}
                  {(score.missing as string[]).map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-xl border p-4">
              <p className="text-sm font-medium">Matched Requirements</p>
              <div className="flex flex-wrap gap-1.5">
                {matchedList.length === 0 && <p className="text-sm text-muted-foreground">None</p>}
                {matchedList.map((m, i) => (
                  <Badge key={i} variant="outline" className="gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                    ✓ {m.label}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="space-y-2 rounded-xl border p-4">
              <p className="text-sm font-medium">Missing Requirements</p>
              <div className="flex flex-wrap gap-1.5">
                {missingList.length === 0 && <p className="text-sm text-muted-foreground">None</p>}
                {missingList.map((m, i) => (
                  <Badge key={i} variant="outline" className="gap-1 bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20">
                    ✕ {m.label}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          {evidenceEntries.length > 0 && (
            <div className="space-y-3 rounded-xl border p-5">
              <p className="flex items-center gap-1.5 font-medium">
                <Quote className="h-4 w-4" />
                Evidence
              </p>
              <div className="space-y-3">
                {evidenceEntries.map(([skill, snippet]) => (
                  <div key={skill} className="border-l-2 border-primary/30 pl-3">
                    <p className="text-sm font-medium">{skill}</p>
                    <p className="text-sm text-muted-foreground italic">&ldquo;{snippet}&rdquo;</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {candidate.experiences.length > 0 && (
            <div className="space-y-3 rounded-xl border p-5">
              <p className="flex items-center gap-1.5 font-medium">
                <Briefcase className="h-4 w-4" />
                Experience
              </p>
              <div className="space-y-4">
                {candidate.experiences.map((exp) => (
                  <div key={exp.id}>
                    <p className="font-medium text-sm">
                      {exp.title ?? "—"} {exp.company && <span className="text-muted-foreground">· {exp.company}</span>}
                    </p>
                    {(exp.startDate || exp.endDate) && (
                      <p className="text-xs text-muted-foreground">
                        {exp.startDate ?? "?"} - {exp.endDate ?? "Present"}
                      </p>
                    )}
                    {exp.description && <p className="mt-1 text-sm text-muted-foreground">{exp.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <CandidateSidebarInfo
            linkedinUrl={candidate.linkedinUrl}
            githubUrl={candidate.githubUrl}
            portfolioUrl={candidate.portfolioUrl}
            education={education}
            certifications={certifications}
            skills={candidate.skills}
          />

          <CandidateNotes
            candidateId={candidate.id}
            initialNotes={candidate.notes.map((n) => ({ id: n.id, body: n.body, createdAt: n.createdAt.toISOString() }))}
          />
        </div>
      </div>
    </div>
  );
}
