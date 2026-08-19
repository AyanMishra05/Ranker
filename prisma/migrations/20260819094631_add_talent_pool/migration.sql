-- CreateEnum
CREATE TYPE "TechCategory" AS ENUM ('FULL_STACK', 'FRONTEND', 'BACKEND', 'DATA_SCIENCE', 'DATA_ANALYTICS', 'AI_ML', 'GENAI_LLM', 'DATA_ENGINEERING', 'DEVOPS_CLOUD', 'CYBERSECURITY', 'MOBILE', 'QA_TESTING', 'UI_UX_DESIGN', 'PRODUCT_MANAGEMENT', 'OTHER');

-- AlterEnum
ALTER TYPE "ProcessingJobType" ADD VALUE 'CATEGORIZE_CANDIDATES';

-- AlterTable
ALTER TABLE "Candidate" ALTER COLUMN "screeningJobId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "ProcessingJob" ALTER COLUMN "screeningJobId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Resume" ALTER COLUMN "screeningJobId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "CandidateCategory" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "primaryCategory" "TechCategory" NOT NULL,
    "primaryConfidence" DOUBLE PRECISION NOT NULL,
    "secondaryCategories" JSONB NOT NULL,
    "reasoning" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateCategoryScore" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "category" "TechCategory" NOT NULL,
    "overallScore" DOUBLE PRECISION NOT NULL,
    "skillDepthScore" DOUBLE PRECISION NOT NULL,
    "projectScore" DOUBLE PRECISION NOT NULL,
    "experienceScore" DOUBLE PRECISION NOT NULL,
    "breadthScore" DOUBLE PRECISION NOT NULL,
    "seniorityScore" DOUBLE PRECISION NOT NULL,
    "consistencyScore" DOUBLE PRECISION NOT NULL,
    "strengths" JSONB NOT NULL,
    "gaps" JSONB NOT NULL,
    "explanation" TEXT,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateCategoryScore_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CandidateCategory_candidateId_key" ON "CandidateCategory"("candidateId");

-- CreateIndex
CREATE INDEX "CandidateCategory_primaryCategory_idx" ON "CandidateCategory"("primaryCategory");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateCategoryScore_candidateId_key" ON "CandidateCategoryScore"("candidateId");

-- CreateIndex
CREATE INDEX "CandidateCategoryScore_category_idx" ON "CandidateCategoryScore"("category");

-- CreateIndex
CREATE INDEX "CandidateCategoryScore_category_overallScore_idx" ON "CandidateCategoryScore"("category", "overallScore");

-- AddForeignKey
ALTER TABLE "CandidateCategory" ADD CONSTRAINT "CandidateCategory_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateCategoryScore" ADD CONSTRAINT "CandidateCategoryScore_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
