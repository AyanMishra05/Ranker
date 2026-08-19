import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { normalizeSkill } from "@/lib/skills-taxonomy";
import { serverError } from "@/lib/api-utils";
import type { Prisma } from "@/generated/prisma/client";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const jobId = sp.get("jobId");
    const ids = sp.get("ids");
    const search = sp.get("search")?.trim();
    const skills = sp.get("skills")?.trim();
    const recommendation = sp.get("recommendation")?.trim();
    const decision = sp.get("decision")?.trim();
    const minScore = sp.get("minScore");
    const maxScore = sp.get("maxScore");
    const minExperience = sp.get("minExperience");
    const maxExperience = sp.get("maxExperience");
    const location = sp.get("location")?.trim();
    const sort = sp.get("sort") ?? "score:desc";
    const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(sp.get("pageSize") ?? "25", 10)));

    const where: Prisma.CandidateWhereInput = {};

    if (ids) {
      where.id = { in: ids.split(",").map((s) => s.trim()).filter(Boolean) };
    } else {
      // JD-scoped candidate search — talent-pool candidates (screeningJobId: null)
      // are a separate browsing surface (/talent-pool) and must never leak in here.
      where.screeningJobId = jobId ?? { not: null };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { currentRole: { contains: search, mode: "insensitive" } },
        { location: { contains: search, mode: "insensitive" } },
      ];
    }

    if (skills) {
      const skillList = skills
        .split(/[,+]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => normalizeSkill(s).canonical);
      if (skillList.length > 0) {
        where.AND = skillList.map((canonical) => ({
          skills: { some: { normalizedSkill: { equals: canonical, mode: "insensitive" as const } } },
        }));
      }
    }

    if (location) {
      where.location = { contains: location, mode: "insensitive" };
    }

    if (recommendation) {
      where.score = {
        ...(where.score as Prisma.CandidateScoreWhereInput | undefined),
        recommendation: { in: recommendation.split(",") as Prisma.EnumRecommendationFilter["in"] },
      };
    }

    if (minScore || maxScore) {
      where.score = {
        ...(where.score as Prisma.CandidateScoreWhereInput | undefined),
        overallScore: {
          ...(minScore ? { gte: parseFloat(minScore) } : {}),
          ...(maxScore ? { lte: parseFloat(maxScore) } : {}),
        },
      };
    }

    if (decision) {
      where.decision = { decision: { in: decision.split(",") as Prisma.EnumDecisionTypeFilter["in"] } };
    }

    if (minExperience || maxExperience) {
      where.totalYearsExperience = {
        ...(minExperience ? { gte: parseFloat(minExperience) } : {}),
        ...(maxExperience ? { lte: parseFloat(maxExperience) } : {}),
      };
    }

    const [sortField, sortDir] = sort.split(":") as [string, "asc" | "desc"];
    const direction: "asc" | "desc" = sortDir === "asc" ? "asc" : "desc";
    let orderBy: Prisma.CandidateOrderByWithRelationInput = { score: { overallScore: direction } };
    if (sortField === "experience") orderBy = { totalYearsExperience: direction };
    if (sortField === "name") orderBy = { name: direction };
    if (sortField === "recent") orderBy = { createdAt: direction };

    const isComparison = !!ids;

    const [candidates, total] = await Promise.all([
      db.candidate.findMany({
        where,
        orderBy,
        ...(isComparison ? {} : { skip: (page - 1) * pageSize, take: pageSize }),
        include: {
          score: true,
          decision: true,
          skills: { select: { skillName: true, category: true } },
          screeningJob: { select: { id: true, title: true } },
        },
      }),
      db.candidate.count({ where }),
    ]);

    return NextResponse.json({ candidates, total, page, pageSize });
  } catch (err) {
    return serverError(err);
  }
}
