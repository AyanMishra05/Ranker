import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  UploadCloud,
  FileSearch,
  BrainCircuit,
  ListChecks,
  Gauge,
  ShieldCheck,
  Users2,
  SlidersHorizontal,
  ScanSearch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ViewDemoButton } from "@/components/landing/view-demo-button";
import { PROTECTED_CHARACTERISTICS_NOTE } from "@/lib/constants";

const STEPS = [
  {
    icon: FileSearch,
    title: "Upload the JD",
    description: "Paste or upload a job description. Ranker extracts must-have and nice-to-have requirements automatically.",
  },
  {
    icon: UploadCloud,
    title: "Upload resumes",
    description: "Drag in 200-300 PDF or DOCX resumes at once. Duplicates and unsupported files are flagged instantly.",
  },
  {
    icon: BrainCircuit,
    title: "AI analyzes candidates",
    description: "Every resume is parsed, matched against the JD, and scored across skills, experience, role, and more.",
  },
  {
    icon: ListChecks,
    title: "Review your ranked shortlist",
    description: "See every candidate ranked with an explainable score, then shortlist, reject, or compare.",
  },
];

const BENEFITS = [
  { icon: Gauge, title: "Screen hundreds of resumes", description: "Process 200-300 resumes per job in batches without freezing your workflow." },
  { icon: ScanSearch, title: "Explainable AI scoring", description: "Every score comes with strengths, gaps, and evidence — never a black box." },
  { icon: BrainCircuit, title: "Semantic resume matching", description: "Goes beyond keyword counts to understand real skill and experience relevance." },
  { icon: UploadCloud, title: "Bulk processing", description: "Background processing with live progress — keep working while resumes are analyzed." },
  { icon: Users2, title: "Candidate comparison", description: "Line up your top candidates side-by-side across every scoring dimension." },
  { icon: SlidersHorizontal, title: "Recruiter-controlled decisions", description: "AI ranks, you decide. Shortlist, reject, or override with your own notes." },
];

const MOCK_CANDIDATES = [
  { name: "Rahul Sharma", role: "Data Engineer", score: 94, rec: "Strong Match" },
  { name: "Priya Singh", role: "Senior Data Engineer", score: 91, rec: "Strong Match" },
  { name: "Aman Gupta", role: "Data Engineer", score: 87, rec: "Good Match" },
  { name: "Chen Wei", role: "Data Engineer", score: 85, rec: "Good Match" },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-semibold tracking-tight">Ranker</span>
          </div>
          <div className="flex items-center gap-2">
            <ViewDemoButton variant="outline" />
            <Button render={<Link href="/jobs/new" />} size="sm" className="gap-1.5">
              Start Screening
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60% 50% at 50% 0%, oklch(0.511 0.262 276.966 / 0.12), transparent)",
          }}
        />
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-2 lg:items-center lg:py-28">
          <div className="space-y-6">
            <Badge variant="outline" className="gap-1.5 text-xs font-medium">
              <Sparkles className="h-3 w-3" />
              AI-native applicant screening
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Find the best candidates in minutes, not hours.
            </h1>
            <p className="max-w-lg text-lg text-muted-foreground">
              Upload a job description and hundreds of resumes. Our AI analyzes, scores, and ranks
              every candidate based on actual job requirements — not keyword counting.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button render={<Link href="/jobs/new" />} size="lg" className="gap-2">
                Start Screening
                <ArrowRight className="h-4 w-4" />
              </Button>
              <ViewDemoButton />
            </div>
            <p className="text-xs text-muted-foreground pt-2">{PROTECTED_CHARACTERISTICS_NOTE}</p>
          </div>

          <div className="relative">
            <div className="rounded-2xl border bg-card shadow-2xl shadow-primary/5">
              <div className="flex items-center justify-between border-b px-5 py-3.5">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">Data Engineer — Ranked Candidates</p>
                  <p className="text-xs text-muted-foreground">247 resumes screened</p>
                </div>
                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30" variant="outline">
                  Screening complete
                </Badge>
              </div>
              <div className="divide-y">
                {MOCK_CANDIDATES.map((c, i) => (
                  <div key={c.name} className="flex items-center gap-3 px-5 py-3.5">
                    <span className="w-5 text-sm font-medium text-muted-foreground">{i + 1}</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-medium">
                      {c.name.split(" ").map((n) => n[0]).join("")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{c.role}</p>
                    </div>
                    <Badge variant="outline" className="text-[11px]">{c.rec}</Badge>
                    <span className="w-8 text-right text-sm font-semibold tabular-nums">{c.score}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-4 -right-4 -z-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
          </div>
        </div>
      </section>

      <section className="border-t bg-muted/30 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 max-w-xl space-y-2">
            <p className="text-sm font-medium text-primary">How it works</p>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              From 300 resumes to your top 20, in four steps.
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <div key={step.title} className="relative space-y-3 rounded-xl border bg-card p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <step.icon className="h-4.5 w-4.5" />
                </div>
                <p className="text-xs font-medium text-muted-foreground">Step {i + 1}</p>
                <p className="font-medium">{step.title}</p>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 max-w-xl space-y-2">
            <p className="text-sm font-medium text-primary">Key benefits</p>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Built for the realities of high-volume hiring.
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <div key={b.title} className="space-y-3 rounded-xl border p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <b.icon className="h-4.5 w-4.5" />
                </div>
                <p className="font-medium">{b.title}</p>
                <p className="text-sm text-muted-foreground">{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t py-20">
        <div className="mx-auto max-w-4xl px-6 text-center space-y-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Decision support, not automatic decisions.
          </h2>
          <p className="mx-auto max-w-2xl text-muted-foreground">{PROTECTED_CHARACTERISTICS_NOTE}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button render={<Link href="/jobs/new" />} size="lg" className="gap-2">
              Start Screening
              <ArrowRight className="h-4 w-4" />
            </Button>
            <ViewDemoButton />
          </div>
        </div>
      </section>

      <footer className="border-t py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} Ranker. AI-native applicant screening.</span>
          <Link href="/dashboard" className="hover:text-foreground">
            Go to app →
          </Link>
        </div>
      </footer>
    </div>
  );
}
