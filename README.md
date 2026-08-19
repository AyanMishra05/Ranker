# Ranker — AI Resume Screening & Ranking Platform

Upload a job description and a batch of resumes; Ranker extracts structured
requirements from the JD, parses every resume, scores each candidate against
the JD across seven weighted dimensions, and ranks them with an explainable
breakdown (strengths, gaps, evidence quotes) instead of a bare number.

See `docs/architecture-plan.md`-equivalent context in the codebase (`src/lib`)
for the pipeline: JD extraction → resume parsing → candidate extraction →
deterministic scoring engine → AI explanation → ranking dashboard.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind v4 + shadcn/ui (Base UI primitives) + Lucide icons
- PostgreSQL via Prisma 7 (driver adapter: `@prisma/adapter-pg`)
- Any OpenAI-compatible LLM endpoint (OpenRouter, NVIDIA NIM, self-hosted vLLM, etc.) — optional
- Local disk file storage for uploaded resumes (never served via a public URL)

## Prerequisites

- Node.js 20+
- A PostgreSQL server reachable via a `DATABASE_URL`. This project was built
  against a local native Postgres install (not Docker), but any Postgres
  works — local, Docker, or hosted (Neon/Supabase).

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in `DATABASE_URL`. Leave
   `AI_API_KEY` blank to run entirely in deterministic fallback mode (no
   external calls, no key required) — this is what Demo Mode uses.

3. Run migrations and seed the skill-synonym table:

   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```

4. Start the dev server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000). Click **View Demo**
   for a pre-populated "Data Engineer" screening job with 20 synthetic
   candidates — no upload or API key needed.

## Talent Pool (JD-independent screening)

Alongside the JD-based flow, **Talent Pool** (`/talent-pool`) lets you upload
resumes with no job description at all. Each candidate is automatically
classified into one of 15 technical categories (Full Stack, AI/ML, DevOps,
etc.) and ranked within it. Classification and category scoring follow the
same AI-or-deterministic-heuristic pattern as the JD flow — see
`src/lib/ai/categorize-candidate.ts` and `src/lib/scoring/category-engine.ts`
— and deliberately weigh *evidence in a work-experience/project description*
over a skill merely appearing in a flat skills list, so a resume that
mentions "Python" and "TensorFlow" once doesn't get misclassified as AI/ML.

Architecturally, a talent-pool resume/candidate is just a normal `Resume`/
`Candidate` row with `screeningJobId: null` — there's no separate table. This
is why the JD pipeline (`src/lib/queue/worker.ts`) and the talent-pool
pipeline share the same parsing/extraction step and only branch at scoring.

## AI provider (optional)

Every AI-assisted step (JD requirement extraction, candidate profile
extraction, and score explanations — never the score math itself, which is
deterministic) has a heuristic fallback and works with **zero configuration**.
To enable real LLM-assisted extraction and phrasing, either:

- Set `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` in `.env`, or
- Go to **Settings → AI Provider** in the app and enter them there (stored
  server-side in the database; the key is never sent back to the browser).

Any endpoint implementing the OpenAI `chat/completions` schema works —
OpenRouter, NVIDIA NIM, a self-hosted vLLM/Ollama server, etc.

## What's deliberately out of scope for this build

- **No authentication.** Single-tenant, local-first tool by design — see the
  project's plan notes if you need to add it back.
- **File storage is local disk** (`uploads/`), not S3. Fine for local/dev use;
  swap `src/lib/storage.ts` for an object-store client to deploy for real.
- **Background processing runs in-process** (no Redis/BullMQ worker). Resume
  parsing and scoring run as a fire-and-forget task in the same Node process
  via Next's `after()`, which is sufficient for `next dev`/`next start` but
  won't survive a serverless deployment target — pair with a real queue if
  deploying to Vercel/serverless.

## Useful scripts

- `scripts/gen-test-resumes.mjs` — generates a synthetic PDF/DOCX/corrupt-file
  fixture set under `scripts/fixtures/` for manually testing the upload
  pipeline (requires `npm install --no-save docx pdf-lib` first; not a
  project dependency).
- `scripts/visual-check.mjs` / `scripts/visual-check-2.mjs` — Playwright
  scripts that walk the whole app (light/dark/mobile) and report console
  errors + screenshots to `scripts/screenshots/`. Requires
  `npm install --no-save playwright && npx playwright install chromium`.
