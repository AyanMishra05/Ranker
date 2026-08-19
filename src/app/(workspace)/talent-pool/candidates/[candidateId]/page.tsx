import { notFound } from "next/navigation";
import Link from "next/link";
import { Mail, Phone, MapPin, Briefcase, CheckCircle2, XCircle, Quote, ArrowLeft, Compass } from "lucide-react";
import { db } from "@/lib/db";
import { BigScoreRing, ScoreBar } from "@/components/shared/score-bar";
import { CandidateHeaderActions } from "@/components/candidates/candidate-header-actions";
import { CandidateNotes } from "@/components/candidates/candidate-notes";
import { CandidateSidebarInfo } from "@/components/candidates/candidate-sidebar-info";
import { Badge } from "@/components/ui/badge";
import { TECH_CATEGORY_META, type TechCategoryKey } from "@/lib/categorization/category-taxonomy";

interface SecondaryCategory {
  category: TechCategoryKey;
  confidence: number;
}

export default async function TalentPoolCandidateDetailPage({
  params,
}: {
  params: Promise<{ candidateId: string }>;
}) {
  const { candidateId } = await params;
  const candidate = await db.candidate.findUnique({
    where: { id: candidateId },
    include: {
      category: true,
      categoryScore: true,
      decision: true,
      skills: true,
      experiences: true,
      notes: { orderBy: { createdAt: "desc" } },
      resume: { select: { originalFilename: true, status: true } },
    },
  });

  if (!candidate || candidate.screeningJobId !== null || !candidate.category || !candidate.categoryScore) {
    notFound();
  }

  const { category, categoryScore } = candidate;
  const secondary = (category.secondaryCategories as unknown as SecondaryCategory[] | null) ?? [];
  const education = (candidate.educationJson as string[] | null) ?? [];
  const certifications = (candidate.certificationsJson as string[] | null) ?? [];

  // Only show evidence actually drawn from a work-experience/project description —
  // a skill's generic evidenceSnippet often just echoes the flat skills list it
  // was extracted from, which isn't real evidence of applied work.
  const seenEvidenceSkills = new Set<string>();
  const evidenceEntries = candidate.experiences.flatMap((exp) => {
    if (!exp.description) return [];
    const lowerDesc = exp.description.toLowerCase();
    return candidate.skills
      .filter((s) => !seenEvidenceSkills.has(s.skillName) && lowerDesc.includes(s.skillName.toLowerCase()))
      .map((s) => {
        seenEvidenceSkills.add(s.skillName);
        const idx = lowerDesc.indexOf(s.skillName.toLowerCase());
        const start = Math.max(0, idx - 40);
        const end = Math.min(exp.description!.length, idx + s.skillName.length + 60);
        return { skillName: s.skillName, snippet: exp.description!.slice(start, end).trim() };
      });
  });

  const strengths = categoryScore.strengths as string[];
  const gaps = categoryScore.gaps as string[];

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-6xl">
      <Link href="/talent-pool" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Talent Pool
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
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1.5 bg-primary/10 text-primary border-primary/20">
              <Compass className="h-3 w-3" />
              {TECH_CATEGORY_META[category.primaryCategory as TechCategoryKey].label}
            </Badge>
            <span className="text-sm text-muted-foreground">{Math.round(category.primaryConfidence)}% confidence</span>
          </div>
          <CandidateHeaderActions candidateId={candidate.id} initialDecision={candidate.decision?.decision ?? "NONE"} />
        </div>
        <BigScoreRing score={categoryScore.overallScore} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="space-y-4 rounded-xl border p-5">
            <h2 className="font-medium">Category Match</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <ScoreBar label="Skill Depth" score={categoryScore.skillDepthScore} />
              <ScoreBar label="Projects" score={categoryScore.projectScore} />
              <ScoreBar label="Experience" score={categoryScore.experienceScore} />
              <ScoreBar label="Breadth" score={categoryScore.breadthScore} />
              <ScoreBar label="Seniority" score={categoryScore.seniorityScore} />
              <ScoreBar label="Consistency" score={categoryScore.consistencyScore} />
            </div>
          </div>

          {categoryScore.explanation && (
            <div className="rounded-xl border bg-primary/5 p-5 text-sm leading-relaxed">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-primary">AI Explanation</p>
              {categoryScore.explanation}
            </div>
          )}

          {category.reasoning && (
            <div className="space-y-2 rounded-xl border p-4">
              <p className="text-sm font-medium">Classification Reasoning</p>
              <p className="text-sm text-muted-foreground">{category.reasoning}</p>
              {secondary.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-xs text-muted-foreground">Also relevant to:</span>
                  {secondary.map((s) => (
                    <Badge key={s.category} variant="outline" className="text-xs">
                      {TECH_CATEGORY_META[s.category].label} · {Math.round(s.confidence)}%
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          {strengths.length + gaps.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 rounded-xl border p-4">
                <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Strengths
                </p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {strengths.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2 rounded-xl border p-4">
                <p className="flex items-center gap-1.5 text-sm font-medium text-red-600 dark:text-red-400">
                  <XCircle className="h-4 w-4" />
                  Potential Gaps
                </p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {gaps.length === 0 && <li>None — strong coverage.</li>}
                  {gaps.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {evidenceEntries.length > 0 && (
            <div className="space-y-3 rounded-xl border p-5">
              <p className="flex items-center gap-1.5 font-medium">
                <Quote className="h-4 w-4" />
                Evidence
              </p>
              <div className="space-y-3">
                {evidenceEntries.map((e) => (
                  <div key={e.skillName} className="border-l-2 border-primary/30 pl-3">
                    <p className="text-sm font-medium">{e.skillName}</p>
                    <p className="text-sm text-muted-foreground italic">&ldquo;{e.snippet}&rdquo;</p>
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
