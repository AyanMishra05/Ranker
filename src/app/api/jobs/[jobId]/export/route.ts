import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { db } from "@/lib/db";
import { notFound, serverError } from "@/lib/api-utils";
import { RECOMMENDATION_META, type RecommendationKey } from "@/lib/constants";

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params;
    const format = req.nextUrl.searchParams.get("format") === "xlsx" ? "xlsx" : "csv";

    const job = await db.screeningJob.findUnique({ where: { id: jobId } });
    if (!job) return notFound("Screening job not found");

    const candidates = await db.candidate.findMany({
      where: { screeningJobId: jobId },
      include: { score: true, decision: true, skills: true },
      orderBy: { score: { overallScore: "desc" } },
    });

    const headers = [
      "Rank",
      "Candidate",
      "Email",
      "Current Role",
      "Experience (yrs)",
      "Overall Score",
      "Skills Score",
      "Experience Score",
      "Matched Must-haves",
      "Missing Must-haves",
      "Recommendation",
      "Recruiter Decision",
    ];

    const rows = candidates.map((c, index) => {
      const matched = (c.score?.matchedRequirements as Array<{ label: string; matched: boolean; type: string }> | null) ?? [];
      const matchedMustHave = matched.filter((m) => m.type === "MUST_HAVE" && m.matched).map((m) => m.label);
      const missingMustHave = matched.filter((m) => m.type === "MUST_HAVE" && !m.matched).map((m) => m.label);
      return [
        index + 1,
        c.name ?? "Unknown",
        c.email ?? "",
        c.currentRole ?? "",
        c.totalYearsExperience ?? "",
        c.score?.overallScore ?? "",
        c.score?.skillsScore ?? "",
        c.score?.experienceScore ?? "",
        matchedMustHave.join("; "),
        missingMustHave.join("; "),
        c.score ? RECOMMENDATION_META[c.score.recommendation as RecommendationKey].label : "",
        c.decision?.decision ?? "NONE",
      ];
    });

    const filenameBase = `${job.title.replace(/[^a-z0-9]+/gi, "_")}_candidates`;

    if (format === "xlsx") {
      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Candidates");
      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${filenameBase}.xlsx"`,
        },
      });
    }

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => csvEscape(cell)).join(","))
      .join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filenameBase}.csv"`,
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
