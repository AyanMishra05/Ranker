import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { hashBuffer, saveResumeFile } from "@/lib/storage";
import { MAX_UPLOAD_MB, SUPPORTED_RESUME_TYPES } from "@/lib/constants";

function inferType(file: File): string | null {
  if (SUPPORTED_RESUME_TYPES.includes(file.type as (typeof SUPPORTED_RESUME_TYPES)[number])) {
    return file.type;
  }
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  return null;
}

export interface ResumeUploadSummary {
  uploaded: number;
  ready: number;
  duplicates: number;
  failed: number;
  failedDetails: { filename: string; reason: string }[];
}

/**
 * Shared by the JD-scoped upload route (`screeningJobId` set, storage bucket
 * = the job id) and the talent-pool upload route (`screeningJobId: null`,
 * storage bucket = TALENT_POOL_BUCKET) — identical validation, dedupe, and
 * storage logic either way.
 */
export async function handleResumeUpload(
  req: NextRequest,
  screeningJobId: string | null,
  storageBucket: string,
): Promise<ResumeUploadSummary> {
  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);

  let ready = 0;
  let duplicates = 0;
  let failed = 0;
  const failedDetails: { filename: string; reason: string }[] = [];

  for (const file of files) {
    const maxBytes = MAX_UPLOAD_MB * 1024 * 1024;
    const mimeType = inferType(file);

    if (!mimeType) {
      failed++;
      failedDetails.push({ filename: file.name, reason: "Unsupported file type" });
      await db.resume.create({
        data: {
          screeningJobId,
          originalFilename: file.name,
          storedPath: "",
          fileHash: `invalid-${crypto.randomUUID()}`,
          fileType: file.type || "unknown",
          sizeBytes: file.size,
          status: "FAILED",
          errorMessage: "Unsupported file type — only PDF and DOCX are accepted.",
        },
      });
      continue;
    }

    if (file.size > maxBytes) {
      failed++;
      failedDetails.push({ filename: file.name, reason: `Exceeds ${MAX_UPLOAD_MB}MB limit` });
      await db.resume.create({
        data: {
          screeningJobId,
          originalFilename: file.name,
          storedPath: "",
          fileHash: `invalid-${crypto.randomUUID()}`,
          fileType: mimeType,
          sizeBytes: file.size,
          status: "FAILED",
          errorMessage: `File exceeds the ${MAX_UPLOAD_MB}MB size limit.`,
        },
      });
      continue;
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.byteLength === 0) {
      failed++;
      failedDetails.push({ filename: file.name, reason: "Empty file" });
      await db.resume.create({
        data: {
          screeningJobId,
          originalFilename: file.name,
          storedPath: "",
          fileHash: `invalid-${crypto.randomUUID()}`,
          fileType: mimeType,
          sizeBytes: 0,
          status: "FAILED",
          errorMessage: "File is empty.",
        },
      });
      continue;
    }

    const fileHash = hashBuffer(buffer);
    const existing = await db.resume.findFirst({
      where: { screeningJobId, fileHash, status: { not: "FAILED" } },
    });

    if (existing) {
      duplicates++;
      await db.resume.create({
        data: {
          screeningJobId,
          originalFilename: file.name,
          storedPath: "",
          fileHash,
          fileType: mimeType,
          sizeBytes: file.size,
          status: "DUPLICATE",
          errorMessage: `Duplicate of ${existing.originalFilename}`,
        },
      });
      continue;
    }

    const resume = await db.resume.create({
      data: {
        screeningJobId,
        originalFilename: file.name,
        storedPath: "",
        fileHash,
        fileType: mimeType,
        sizeBytes: file.size,
        status: "PENDING",
      },
    });

    const storedPath = await saveResumeFile(storageBucket, resume.id, file.name, buffer);
    await db.resume.update({ where: { id: resume.id }, data: { storedPath } });
    ready++;
  }

  return { uploaded: files.length, ready, duplicates, failed, failedDetails };
}

export async function listResumes(screeningJobId: string | null) {
  return db.resume.findMany({
    where: { screeningJobId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      originalFilename: true,
      status: true,
      errorMessage: true,
      sizeBytes: true,
      createdAt: true,
    },
  });
}
