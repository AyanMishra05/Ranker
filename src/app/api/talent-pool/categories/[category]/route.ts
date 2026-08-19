import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { normalizeSkill } from "@/lib/skills-taxonomy";
import { badRequest, serverError } from "@/lib/api-utils";
import { TECH_CATEGORIES, type TechCategoryKey } from "@/lib/categorization/category-taxonomy";
import type { Prisma } from "@/generated/prisma/client";

export async function GET(req: NextRequest, { params }: { params: Promise<{ category: string }> }) {
  try {
    const { category } = await params;
    if (!TECH_CATEGORIES.includes(category as TechCategoryKey)) {
      return badRequest(`Unknown category: ${category}`);
    }

    const sp = req.nextUrl.searchParams;
    const search = sp.get("search")?.trim();
    const skills = sp.get("skills")?.trim();
    const decision = sp.get("decision")?.trim();
    const minScore = sp.get("minScore");
    const sort = sp.get("sort") ?? "score:desc";
    const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(sp.get("pageSize") ?? "25", 10)));

    const where: Prisma.CandidateWhereInput = {
      screeningJobId: null,
      category: { primaryCategory: category as TechCategoryKey },
    };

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

    if (decision) {
      where.decision = { decision: { in: decision.split(",") as Prisma.EnumDecisionTypeFilter["in"] } };
    }

    if (minScore) {
      where.categoryScore = { overallScore: { gte: parseFloat(minScore) } };
    }

    const [sortField, sortDir] = sort.split(":") as [string, "asc" | "desc"];
    const direction: "asc" | "desc" = sortDir === "asc" ? "asc" : "desc";
    let orderBy: Prisma.CandidateOrderByWithRelationInput = { categoryScore: { overallScore: direction } };
    if (sortField === "experience") orderBy = { totalYearsExperience: direction };
    if (sortField === "name") orderBy = { name: direction };
    if (sortField === "recent") orderBy = { createdAt: direction };

    const [candidates, total] = await Promise.all([
      db.candidate.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          categoryScore: true,
          category: true,
          decision: true,
          skills: { select: { skillName: true, category: true } },
        },
      }),
      db.candidate.count({ where }),
    ]);

    return NextResponse.json({ candidates, total, page, pageSize });
  } catch (err) {
    return serverError(err);
  }
}
