-- CreateEnum
CREATE TYPE "RequirementType" AS ENUM ('MUST_HAVE', 'NICE_TO_HAVE');

-- CreateEnum
CREATE TYPE "RequirementCategory" AS ENUM ('SKILL', 'EXPERIENCE', 'EDUCATION', 'ROLE', 'CERTIFICATION');

-- CreateEnum
CREATE TYPE "ScreeningJobStatus" AS ENUM ('DRAFT', 'PROCESSING', 'READY');

-- CreateEnum
CREATE TYPE "EmploymentType" AS ENUM ('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP');

-- CreateEnum
CREATE TYPE "ResumeStatus" AS ENUM ('PENDING', 'PARSING', 'PARSED', 'FAILED', 'DUPLICATE');

-- CreateEnum
CREATE TYPE "SkillCategory" AS ENUM ('LANGUAGE', 'FRAMEWORK', 'DATABASE', 'CLOUD', 'TOOL', 'PLATFORM', 'DOMAIN');

-- CreateEnum
CREATE TYPE "Recommendation" AS ENUM ('STRONG_MATCH', 'GOOD_MATCH', 'POTENTIAL_MATCH', 'WEAK_MATCH', 'NOT_A_MATCH');

-- CreateEnum
CREATE TYPE "DecisionType" AS ENUM ('NONE', 'SHORTLIST', 'REJECT', 'MAYBE');

-- CreateEnum
CREATE TYPE "ProcessingJobType" AS ENUM ('PARSE_RESUMES', 'SCORE_CANDIDATES');

-- CreateEnum
CREATE TYPE "ProcessingJobStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'COMPLETED_WITH_ERRORS', 'FAILED');

-- CreateTable
CREATE TABLE "ScreeningJob" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "jobDescription" TEXT NOT NULL,
    "location" TEXT,
    "employmentType" "EmploymentType",
    "minEducation" TEXT,
    "experienceRequired" TEXT,
    "status" "ScreeningJobStatus" NOT NULL DEFAULT 'DRAFT',
    "scoringWeights" JSONB NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScreeningJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobRequirement" (
    "id" TEXT NOT NULL,
    "screeningJobId" TEXT NOT NULL,
    "type" "RequirementType" NOT NULL,
    "category" "RequirementCategory" NOT NULL,
    "label" TEXT NOT NULL,
    "normalizedKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Resume" (
    "id" TEXT NOT NULL,
    "screeningJobId" TEXT NOT NULL,
    "originalFilename" TEXT NOT NULL,
    "storedPath" TEXT NOT NULL,
    "fileHash" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "status" "ResumeStatus" NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "rawText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Resume_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Candidate" (
    "id" TEXT NOT NULL,
    "resumeId" TEXT NOT NULL,
    "screeningJobId" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "location" TEXT,
    "linkedinUrl" TEXT,
    "githubUrl" TEXT,
    "portfolioUrl" TEXT,
    "currentRole" TEXT,
    "totalYearsExperience" DOUBLE PRECISION,
    "relevantYearsExperience" DOUBLE PRECISION,
    "educationJson" JSONB,
    "certificationsJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Candidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateSkill" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "skillName" TEXT NOT NULL,
    "normalizedSkill" TEXT NOT NULL,
    "category" "SkillCategory" NOT NULL,
    "evidenceSnippet" TEXT,

    CONSTRAINT "CandidateSkill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateExperience" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "title" TEXT,
    "company" TEXT,
    "startDate" TEXT,
    "endDate" TEXT,
    "description" TEXT,

    CONSTRAINT "CandidateExperience_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateScore" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "screeningJobId" TEXT NOT NULL,
    "overallScore" DOUBLE PRECISION NOT NULL,
    "skillsScore" DOUBLE PRECISION NOT NULL,
    "experienceScore" DOUBLE PRECISION NOT NULL,
    "roleScore" DOUBLE PRECISION NOT NULL,
    "projectScore" DOUBLE PRECISION NOT NULL,
    "educationScore" DOUBLE PRECISION NOT NULL,
    "seniorityScore" DOUBLE PRECISION NOT NULL,
    "niceToHaveScore" DOUBLE PRECISION NOT NULL,
    "mustHaveMatched" INTEGER NOT NULL,
    "mustHaveTotal" INTEGER NOT NULL,
    "strengths" JSONB NOT NULL,
    "missing" JSONB NOT NULL,
    "matchedRequirements" JSONB NOT NULL,
    "evidence" JSONB NOT NULL,
    "recommendation" "Recommendation" NOT NULL,
    "explanation" TEXT,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruiterDecision" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "decision" "DecisionType" NOT NULL DEFAULT 'NONE',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruiterDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessingJob" (
    "id" TEXT NOT NULL,
    "screeningJobId" TEXT NOT NULL,
    "type" "ProcessingJobType" NOT NULL,
    "status" "ProcessingJobStatus" NOT NULL DEFAULT 'PENDING',
    "totalItems" INTEGER NOT NULL DEFAULT 0,
    "processedItems" INTEGER NOT NULL DEFAULT 0,
    "failedItems" INTEGER NOT NULL DEFAULT 0,
    "currentItemLabel" TEXT,
    "errorLog" JSONB,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessingJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillSynonym" (
    "id" TEXT NOT NULL,
    "canonical" TEXT NOT NULL,
    "variant" TEXT NOT NULL,
    "category" "SkillCategory" NOT NULL,

    CONSTRAINT "SkillSynonym_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppSettings" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "scoringWeights" JSONB NOT NULL,
    "aiBaseUrl" TEXT,
    "aiModel" TEXT,
    "processingBatchSize" INTEGER NOT NULL DEFAULT 5,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ScreeningJob_createdAt_idx" ON "ScreeningJob"("createdAt");

-- CreateIndex
CREATE INDEX "JobRequirement_screeningJobId_idx" ON "JobRequirement"("screeningJobId");

-- CreateIndex
CREATE INDEX "Resume_screeningJobId_idx" ON "Resume"("screeningJobId");

-- CreateIndex
CREATE INDEX "Resume_screeningJobId_fileHash_idx" ON "Resume"("screeningJobId", "fileHash");

-- CreateIndex
CREATE UNIQUE INDEX "Candidate_resumeId_key" ON "Candidate"("resumeId");

-- CreateIndex
CREATE INDEX "Candidate_screeningJobId_idx" ON "Candidate"("screeningJobId");

-- CreateIndex
CREATE INDEX "CandidateSkill_candidateId_idx" ON "CandidateSkill"("candidateId");

-- CreateIndex
CREATE INDEX "CandidateSkill_normalizedSkill_idx" ON "CandidateSkill"("normalizedSkill");

-- CreateIndex
CREATE INDEX "CandidateExperience_candidateId_idx" ON "CandidateExperience"("candidateId");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateScore_candidateId_key" ON "CandidateScore"("candidateId");

-- CreateIndex
CREATE INDEX "CandidateScore_screeningJobId_idx" ON "CandidateScore"("screeningJobId");

-- CreateIndex
CREATE INDEX "CandidateScore_screeningJobId_overallScore_idx" ON "CandidateScore"("screeningJobId", "overallScore");

-- CreateIndex
CREATE UNIQUE INDEX "RecruiterDecision_candidateId_key" ON "RecruiterDecision"("candidateId");

-- CreateIndex
CREATE INDEX "Note_candidateId_idx" ON "Note"("candidateId");

-- CreateIndex
CREATE INDEX "ProcessingJob_screeningJobId_idx" ON "ProcessingJob"("screeningJobId");

-- CreateIndex
CREATE UNIQUE INDEX "SkillSynonym_variant_key" ON "SkillSynonym"("variant");

-- CreateIndex
CREATE INDEX "SkillSynonym_canonical_idx" ON "SkillSynonym"("canonical");

-- AddForeignKey
ALTER TABLE "JobRequirement" ADD CONSTRAINT "JobRequirement_screeningJobId_fkey" FOREIGN KEY ("screeningJobId") REFERENCES "ScreeningJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_screeningJobId_fkey" FOREIGN KEY ("screeningJobId") REFERENCES "ScreeningJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Candidate" ADD CONSTRAINT "Candidate_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Candidate" ADD CONSTRAINT "Candidate_screeningJobId_fkey" FOREIGN KEY ("screeningJobId") REFERENCES "ScreeningJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateSkill" ADD CONSTRAINT "CandidateSkill_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateExperience" ADD CONSTRAINT "CandidateExperience_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateScore" ADD CONSTRAINT "CandidateScore_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateScore" ADD CONSTRAINT "CandidateScore_screeningJobId_fkey" FOREIGN KEY ("screeningJobId") REFERENCES "ScreeningJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruiterDecision" ADD CONSTRAINT "RecruiterDecision_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingJob" ADD CONSTRAINT "ProcessingJob_screeningJobId_fkey" FOREIGN KEY ("screeningJobId") REFERENCES "ScreeningJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
